#!/usr/bin/env python3
"""
ImpotsLean — 10,000+ Case Differential Verification & Marginal-Rate Cliff Scanner.

Generates 10,000+ deterministic randomized + boundary-stress test cases across all 4
formalized 2026 French tax rule modules:
  1. IR + Quotient Familial + DOM + Décote + CEHR (CGI Art. 193, 194, 197, 223 sexies)
  2. IS + PME 15% Reduced Rate + CSIS             (CGI Art. 219, 235 ter ZC)
  3. IFI + Entry Threshold + Décote               (CGI Art. 964, 977)
  4. Micro-BIC / Micro-BNC + TVA Franchise        (CGI Art. 50-0, 102 ter, 293 B)

Feeds the entire batch to the real Lean 4 evaluator
  (`lake env lean --run ImpotsLean/Checks/FuzzRunner.lean`)
and cross-checks EVERY single intermediate and final output against:
  (A) An independent Python statutory reference implementation built from first
      principles directly from CGI text using exact `fractions.Fraction` and
      `decimal.Decimal` arithmetic (zero floating-point rounding).
  (B) Curated hand-verified official 2026 barème golden test vectors.

Also automatically scans all 10,000+ evaluated outputs for peak marginal tax rates
and statutory cliffs ("effets de seuil"), saving a full JSON report to
`/home/pc1/dev/impots-lean/build/fuzz_report.json`.
"""

from __future__ import annotations

import json
import math
import random
import subprocess
import sys
import time
from dataclasses import dataclass
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
LEAN_DIR = PROJECT_ROOT / "lean"
REPORT_PATH = PROJECT_ROOT / "build" / "fuzz_report.json"

RNG_SEED = 20260221  # LOI n° 2026-103 effective date (2026-02-21)


# =============================================================================
# 1. Independent Statutory Reference Implementation (Exact Fraction / Decimal)
#    Written directly from live 2026 CGI statutory text.
# =============================================================================

# --- CGI Art. 197 (LOI n° 2026-103, LEGIARTI000053542636) ---
IR_BRACKETS_2026 = (
    (0, 11_600, Fraction(0, 100)),
    (11_600, 29_579, Fraction(11, 100)),
    (29_579, 84_577, Fraction(30, 100)),
    (84_577, 181_917, Fraction(41, 100)),
    (181_917, None, Fraction(45, 100)),
)
IR_PLAFOND_DEMI_PART_EUR = Decimal("1807")
IR_PLAFOND_PARENT_ISOLE_EUR = Decimal("4262")
IR_DECOTE_SEUIL_CELIB_EUR = Decimal("897")
IR_DECOTE_SEUIL_COUPLE_EUR = Decimal("1483")
IR_DECOTE_TAUX = Fraction(4525, 10_000)  # 45.25%

# --- CGI Art. 197 I-3 (DOM abatement) ---
DOM_RULES = {
    "metropole": (Fraction(0, 100), Decimal("0")),
    "dom30Pct": (Fraction(30, 100), Decimal("2450")),
    "dom40Pct": (Fraction(40, 100), Decimal("4050")),
}

# --- CGI Art. 223 sexies (CEHR) ---
CEHR_BRACKETS = {
    "celibataire": ((250_000, 500_000, Fraction(3, 100)), (500_000, None, Fraction(4, 100))),
    "parentIsole": ((250_000, 500_000, Fraction(3, 100)), (500_000, None, Fraction(4, 100))),
    "couple": ((500_000, 1_000_000, Fraction(3, 100)), (1_000_000, None, Fraction(4, 100))),
}


def ref_ir_bareme_par_part_centimes(r_euros: int) -> int:
    """CGI Art. 197 I-1 progressive schedule for 1 share, exact centimes."""
    tax_eur = Fraction(0)
    for lo, hi, rate in IR_BRACKETS_2026:
        if r_euros <= lo:
            continue
        upper = r_euros if hi is None else min(r_euros, hi)
        tax_eur += Fraction(upper - lo) * rate
    centimes = tax_eur * 100
    assert centimes.denominator == 1, f"Non-integer centimes from bareme: {centimes}"
    return int(centimes)


def ref_ir_impot_brut_centimes(r_euros: int, q_parts: int) -> int:
    """CGI Art. 193 & 197 I-1 gross tax for R euros and q_parts quarter-parts."""
    if q_parts == 0:
        return 0
    parts = Fraction(q_parts, 4)
    revenu_par_part = math.floor(Fraction(r_euros) / parts)
    brut_exact_centimes = Fraction(ref_ir_bareme_par_part_centimes(revenu_par_part)) * parts
    return math.floor(brut_exact_centimes)


def ref_ir_eval(r_euros: int, sit: str, dom: str, q_parts: int) -> tuple[int, ...]:
    """Full CGI Art. 193, 194, 197, 223 sexies reference pipeline (exact centimes)."""
    base_q = 8 if sit == "couple" else 4
    brut = ref_ir_impot_brut_centimes(r_euros, q_parts)

    # Art. 197 I-2: Plafonnement du quotient familial
    if q_parts <= base_q:
        plafond_qf = 0
    else:
        extra_q = q_parts - base_q
        if sit == "parentIsole":
            first_child_q = min(extra_q, 4)
            rem_q = extra_q - first_child_q
            # First full child part (4 quarter-parts) capped at 4,262 €; extra half-parts at 1,807 €
            plaf_eur = (
                Fraction(first_child_q, 4) * Fraction(int(IR_PLAFOND_PARENT_ISOLE_EUR))
                + Fraction(rem_q, 2) * Fraction(int(IR_PLAFOND_DEMI_PART_EUR))
            )
        else:
            # 1,807 € per half-part (= 2 quarter-parts)
            plaf_eur = Fraction(extra_q, 2) * Fraction(int(IR_PLAFOND_DEMI_PART_EUR))
        plafond_qf = math.floor(plaf_eur * 100)

    tax_base = ref_ir_impot_brut_centimes(r_euros, base_q)
    min_allowed = max(0, tax_base - plafond_qf)
    after_qf = max(brut, min_allowed)

    # Art. 197 I-3: Réduction DOM (applied BEFORE décote!)
    dom_rate, dom_cap_eur = DOM_RULES[dom]
    dom_cap_cents = int(dom_cap_eur * 100)
    red_dom = min(math.floor(Fraction(after_qf) * dom_rate), dom_cap_cents)
    after_dom = after_qf - red_dom

    # Art. 197 I-4-a: Décote
    seuil_cents = int((IR_DECOTE_SEUIL_COUPLE_EUR if sit == "couple" else IR_DECOTE_SEUIL_CELIB_EUR) * 100)
    decote_reduction = math.floor(Fraction(after_dom) * IR_DECOTE_TAUX)
    raw_decote = max(0, seuil_cents - decote_reduction)
    decote = min(after_dom, raw_decote)

    net_complet = after_dom - decote

    # Art. 223 sexies: CEHR
    cehr_eur = Fraction(0)
    for lo, hi, rate in CEHR_BRACKETS[sit]:
        if r_euros <= lo:
            continue
        upper = r_euros if hi is None else min(r_euros, hi)
        cehr_eur += Fraction(upper - lo) * rate
    cehr_cents = cehr_eur * 100
    assert cehr_cents.denominator == 1
    cehr = int(cehr_cents)

    total = net_complet + cehr
    return (brut, plafond_qf, after_qf, red_dom, decote, net_complet, cehr, total)


# --- CGI Art. 219 & 235 ter ZC (IS + CSIS) ---
IS_RATE_NORMAL = Fraction(25, 100)
IS_RATE_PME = Fraction(15, 100)
IS_PME_BENEF_CAP = 42_500
IS_PME_CA_CAP = 10_000_000
CSIS_CA_THRESHOLD = 7_630_000
CSIS_IS_ABATEMENT_EUR = 763_000
CSIS_RATE = Fraction(33, 1_000)  # 3.3%


def ref_is_eval(benefice: int, ca: int, pme_flag: int) -> tuple[int, ...]:
    """CGI Art. 219 I / I-b & Art. 235 ter ZC exact reference."""
    elig = 1 if (ca <= IS_PME_CA_CAP and bool(pme_flag)) else 0
    if elig:
        tr_pme = min(benefice, IS_PME_BENEF_CAP)
        tr_norm = max(0, benefice - IS_PME_BENEF_CAP)
        is_eur = Fraction(tr_pme) * IS_RATE_PME + Fraction(tr_norm) * IS_RATE_NORMAL
    else:
        is_eur = Fraction(benefice) * IS_RATE_NORMAL
    is_cents_exact = is_eur * 100
    assert is_cents_exact.denominator == 1
    is_cents = int(is_cents_exact)

    is_std_exact = Fraction(benefice) * IS_RATE_NORMAL * 100
    assert is_std_exact.denominator == 1
    is_std = int(is_std_exact)

    is_euros_floor = is_cents // 100
    if ca < CSIS_CA_THRESHOLD or is_euros_floor <= CSIS_IS_ABATEMENT_EUR:
        csis = 0
    else:
        csis = math.floor(Fraction(is_euros_floor - CSIS_IS_ABATEMENT_EUR) * CSIS_RATE * 100)

    total = is_cents + csis
    return (elig, is_cents, is_std, csis, total)


# --- CGI Art. 964 & 977 (IFI) ---
IFI_BRACKETS = (
    (800_000, 1_300_000, Fraction(50, 10_000)),    # 0.50%
    (1_300_000, 2_570_000, Fraction(70, 10_000)),  # 0.70%
    (2_570_000, 5_000_000, Fraction(100, 10_000)), # 1.00%
    (5_000_000, 10_000_000, Fraction(125, 10_000)),# 1.25%
    (10_000_000, None, Fraction(150, 10_000)),     # 1.50%
)


def ref_ifi_eval(patrimoine: int) -> tuple[int, ...]:
    """CGI Art. 964 & 977 exact reference in ten-thousandths of a euro and centimes."""
    brut_eur = Fraction(0)
    for lo, hi, rate in IFI_BRACKETS:
        if patrimoine <= lo:
            continue
        upper = patrimoine if hi is None else min(patrimoine, hi)
        brut_eur += Fraction(upper - lo) * rate
    brut_10k_exact = brut_eur * 10_000
    assert brut_10k_exact.denominator == 1
    brut_10k = int(brut_10k_exact)

    if 1_300_000 <= patrimoine < 1_400_000:
        dec_eur = Fraction(17_500) - Fraction(125, 10_000) * patrimoine
        dec_10k_exact = dec_eur * 10_000
        assert dec_10k_exact.denominator == 1
        dec_10k = int(dec_10k_exact)
    else:
        dec_10k = 0

    net_10k = 0 if patrimoine <= 1_300_000 else brut_10k - dec_10k
    net_cents = net_10k // 100
    return (brut_10k, dec_10k, net_10k, net_cents)


# --- CGI Art. 50-0, 102 ter, 293 B (Micro-Entreprise & TVA Franchise) ---
MICRO_PARAMS = {
    "bicVente": (203_100, Fraction(71, 100)),
    "bicService": (83_600, Fraction(50, 100)),
    "bicMeubleTourismeNonClasse": (15_000, Fraction(30, 100)),
    "bnc": (83_600, Fraction(34, 100)),
}
MICRO_ABAT_MIN = 305
TVA_BIENS_BASE, TVA_BIENS_MAJORE = 85_000, 93_500
TVA_SERV_BASE, TVA_SERV_MAJORE = 37_500, 41_250


def ref_micro_eval(act: str, ca_prev: int, ca_curr: int) -> tuple[int, ...]:
    """CGI Art. 50-0, 102 ter & 293 B exact reference."""
    plafond, abat_rate = MICRO_PARAMS[act]
    elig = 1 if ca_prev <= plafond else 0
    pct_abat = math.floor(Fraction(ca_curr) * abat_rate)
    abat = min(ca_curr, max(pct_abat, MICRO_ABAT_MIN))
    benef = ca_curr - abat
    tva_biens = 1 if (ca_prev <= TVA_BIENS_BASE and ca_curr <= TVA_BIENS_MAJORE) else 0
    tva_serv = 1 if (ca_prev <= TVA_SERV_BASE and ca_curr <= TVA_SERV_MAJORE) else 0
    return (elig, abat, benef, tva_biens, tva_serv)


# =============================================================================
# 2. Curated Hand-Verified Official 2026 Barème Golden Test Vectors
# =============================================================================

@dataclass(frozen=True)
class GoldenVector:
    id: str
    model: str
    description: str
    cgi_ref: str
    input_line: str
    expected_tuple: tuple[int, ...]
    expected_headline: str


GOLDEN_VECTORS: list[GoldenVector] = [
    # --- IR + DOM + QF + CEHR ---
    GoldenVector(
        id="IR-G01",
        model="IR",
        description="Single 1p Métropole at exact 0% statutory threshold (11,600 €)",
        cgi_ref="CGI Art. 197 I-1",
        input_line="IR 11600 celibataire metropole 4",
        expected_tuple=(0, 0, 0, 0, 0, 0, 0, 0),
        expected_headline="IR net = 0.00 €",
    ),
    GoldenVector(
        id="IR-G02",
        model="IR",
        description="Single 1p Métropole 20,000 € (11% bracket + 45.25% décote)",
        cgi_ref="CGI Art. 197 I-1 & I-4-a",
        input_line="IR 20000 celibataire metropole 4",
        expected_tuple=(92_400, 0, 92_400, 0, 47_889, 44_511, 0, 44_511),
        expected_headline="Brut 924.00 € - Décote 478.89 € = Net 445.11 €",
    ),
    GoldenVector(
        id="IR-G03",
        model="IR",
        description="Single 1p Métropole 29,579 € (exact 11%->30% boundary, décote still active)",
        cgi_ref="CGI Art. 197 I-1 & I-4-a",
        input_line="IR 29579 celibataire metropole 4",
        expected_tuple=(197_769, 0, 197_769, 0, 210, 197_559, 0, 197_559),
        expected_headline="Brut 1,977.69 € - Décote 2.10 € = Net 1,975.59 €",
    ),
    GoldenVector(
        id="IR-G04",
        model="IR",
        description="Single 1p Métropole 29,594 € (+15 € into 30% bracket: 43.60% collision)",
        cgi_ref="CGI Art. 197 I-1 & I-4-a",
        input_line="IR 29594 celibataire metropole 4",
        expected_tuple=(198_219, 0, 198_219, 0, 6, 198_213, 0, 198_213),
        expected_headline="Brut 1,982.19 € - Décote 0.06 € = Net 1,982.13 € (+6.54 € / +15 € = 43.60%)",
    ),
    GoldenVector(
        id="IR-G05",
        model="IR",
        description="Single 1p Métropole 50,000 € (30% bracket, zero décote)",
        cgi_ref="CGI Art. 197 I-1",
        input_line="IR 50000 celibataire metropole 4",
        expected_tuple=(810_399, 0, 810_399, 0, 0, 810_399, 0, 810_399),
        expected_headline="IR net = 8,103.99 €",
    ),
    GoldenVector(
        id="IR-G06",
        model="IR",
        description="Single 1p DOM-30% (Guadeloupe/Martinique/Réunion) 50,000 € (under 2,450 € cap)",
        cgi_ref="CGI Art. 197 I-3",
        input_line="IR 50000 celibataire dom30Pct 4",
        expected_tuple=(810_399, 0, 810_399, 243_119, 0, 567_280, 0, 567_280),
        expected_headline="8,103.99 € - DOM 2,431.19 € = 5,672.80 €",
    ),
    GoldenVector(
        id="IR-G07",
        model="IR",
        description="Single 1p DOM-40% (Guyane/Mayotte) 100,000 € (capped at 4,050 €)",
        cgi_ref="CGI Art. 197 I-3",
        input_line="IR 100000 celibataire dom40Pct 4",
        expected_tuple=(2_480_052, 0, 2_480_052, 405_000, 0, 2_075_052, 0, 2_075_052),
        expected_headline="24,800.52 € - DOM cap 4,050.00 € = 20,750.52 €",
    ),
    GoldenVector(
        id="IR-G08",
        model="IR",
        description="Couple 3 parts (2 children) Métropole 120,000 € (QF cap 2 × 1,807 € = 3,614 €)",
        cgi_ref="CGI Art. 197 I-2",
        input_line="IR 120000 couple metropole 12",
        expected_tuple=(1_531_197, 361_400, 1_859_398, 0, 0, 1_859_398, 0, 1_859_398),
        expected_headline="Base 22,207.98 € - Cap 3,614.00 € = 18,593.98 €",
    ),
    GoldenVector(
        id="IR-G09",
        model="IR",
        description="Parent isolé 2 parts (1 child) Métropole 80,000 € (Art. 194 II 4,262 € cap)",
        cgi_ref="CGI Art. 194 II & 197 I-2",
        input_line="IR 80000 parentIsole metropole 8",
        expected_tuple=(1_020_798, 426_200, 1_284_199, 0, 0, 1_284_199, 0, 1_284_199),
        expected_headline="Base 17,103.99 € - Parent isolé cap 4,262.00 € = 12,841.99 €",
    ),
    GoldenVector(
        id="IR-G10",
        model="IR",
        description="Single 1p Métropole 600,000 € (45% IR + 3%/4% CEHR = 49% top marginal)",
        cgi_ref="CGI Art. 197 I-1 & 223 sexies",
        input_line="IR 600000 celibataire metropole 4",
        expected_tuple=(24_652_384, 0, 24_652_384, 0, 0, 24_652_384, 1_150_000, 25_802_384),
        expected_headline="IR 246,523.84 € + CEHR 11,500.00 € = 258,023.84 €",
    ),
    GoldenVector(
        id="IR-G11",
        model="IR",
        description="Couple 2p Métropole 1,200,000 € (couple CEHR 500k/1M thresholds)",
        cgi_ref="CGI Art. 197 I-1 & 223 sexies",
        input_line="IR 1200000 couple metropole 8",
        expected_tuple=(49_304_768, 0, 49_304_768, 0, 0, 49_304_768, 2_300_000, 51_604_768),
        expected_headline="IR 493,047.68 € + CEHR 23,000.00 € = 516,047.68 €",
    ),
    # --- IS + PME + CSIS ---
    GoldenVector(
        id="IS-G01",
        model="IS",
        description="PME at exact 42,500 € reduced-rate profit cap (15% rate)",
        cgi_ref="CGI Art. 219 I-b",
        input_line="IS 42500 500000 1",
        expected_tuple=(1, 637_500, 1_062_500, 0, 637_500),
        expected_headline="IS PME = 6,375.00 € (vs 10,625.00 € normal; max 4,250.00 € saving)",
    ),
    GoldenVector(
        id="IS-G02",
        model="IS",
        description="PME profit 50,000 €, CA = 10,000,000 € (last euro of PME eligibility)",
        cgi_ref="CGI Art. 219 I-b",
        input_line="IS 50000 10000000 1",
        expected_tuple=(1, 825_000, 1_250_000, 0, 825_000),
        expected_headline="IS PME = 8,250.00 €",
    ),
    GoldenVector(
        id="IS-G03",
        model="IS",
        description="PME profit 50,000 €, CA = 10,000,001 € (+1 € CA triggers +4,250 € cliff!)",
        cgi_ref="CGI Art. 219 I-b",
        input_line="IS 50000 10000001 1",
        expected_tuple=(0, 1_250_000, 1_250_000, 0, 1_250_000),
        expected_headline="IS Normal = 12,500.00 € (+4,250.00 € cliff = 425,000% marginal on CA)",
    ),
    GoldenVector(
        id="IS-G04",
        model="IS",
        description="Large corporation profit 4,000,000 €, CA 20,000,000 € (25% IS + 3.3% CSIS)",
        cgi_ref="CGI Art. 219 I & 235 ter ZC",
        input_line="IS 4000000 20000000 0",
        expected_tuple=(0, 100_000_000, 100_000_000, 782_100, 100_782_100),
        expected_headline="IS 1,000,000.00 € + CSIS 7,821.00 € = 1,007,821.00 €",
    ),
    # --- IFI ---
    GoldenVector(
        id="IFI-G01",
        model="IFI",
        description="Net real-estate wealth 1,300,000 € (exact Art. 964 exemption threshold)",
        cgi_ref="CGI Art. 964",
        input_line="IFI 1300000",
        expected_tuple=(25_000_000, 12_500_000, 0, 0),
        expected_headline="IFI net = 0.00 €",
    ),
    GoldenVector(
        id="IFI-G02",
        model="IFI",
        description="Net real-estate wealth 1,300,001 € (+1 € entry cliff = +1,250.0195 €!)",
        cgi_ref="CGI Art. 964 & 977",
        input_line="IFI 1300001",
        expected_tuple=(25_000_070, 12_499_875, 12_500_195, 125_001),
        expected_headline="IFI net = 1,250.0195 € (125,001.95% marginal cliff!)",
    ),
    GoldenVector(
        id="IFI-G03",
        model="IFI",
        description="Net real-estate wealth 1,400,000 € (exact continuous décote exit)",
        cgi_ref="CGI Art. 977-2",
        input_line="IFI 1400000",
        expected_tuple=(32_000_000, 0, 32_000_000, 320_000),
        expected_headline="IFI net = 3,200.00 € (décote = 0.00 €)",
    ),
    GoldenVector(
        id="IFI-G04",
        model="IFI",
        description="Net real-estate wealth 15,000,000 € (all 5 brackets through 1.50%)",
        cgi_ref="CGI Art. 977-1",
        input_line="IFI 15000000",
        expected_tuple=(1_731_900_000, 0, 1_731_900_000, 17_319_000),
        expected_headline="IFI net = 173,190.00 €",
    ),
    # --- Micro-BIC/BNC + TVA Franchise ---
    GoldenVector(
        id="MICRO-G01",
        model="MICRO",
        description="Micro-BIC Vente 100,000 € (71% abatement, eligible micro, above TVA franchise)",
        cgi_ref="CGI Art. 50-0 1° & 293 B",
        input_line="MICRO bicVente 100000 100000",
        expected_tuple=(1, 71_000, 29_000, 0, 0),
        expected_headline="Eligible Micro, Abattement 71,000 €, Bénéfice 29,000 €, TVA Biens=0",
    ),
    GoldenVector(
        id="MICRO-G02",
        model="MICRO",
        description="Meublé de tourisme non classé 15,000 € (exact Loi Le Meur ceiling)",
        cgi_ref="CGI Art. 50-0 1° bis",
        input_line="MICRO bicMeubleTourismeNonClasse 15000 15000",
        expected_tuple=(1, 4_500, 10_500, 1, 1),
        expected_headline="Eligible Micro=1, Abattement 4,500 € (30%), Bénéfice 10,500 €",
    ),
    GoldenVector(
        id="MICRO-G03",
        model="MICRO",
        description="Meublé de tourisme non classé 15,001 € (+1 € disqualifies from micro-BIC!)",
        cgi_ref="CGI Art. 50-0 1° bis",
        input_line="MICRO bicMeubleTourismeNonClasse 15001 15001",
        expected_tuple=(0, 4_500, 10_501, 1, 1),
        expected_headline="Eligible Micro=0 (forced régime réel!)",
    ),
    GoldenVector(
        id="MICRO-G04",
        model="MICRO",
        description="Micro-BNC caPrev=37,500 € / caCurr=41,250 € (exact Art. 293 B service TVA limit)",
        cgi_ref="CGI Art. 102 ter & 293 B",
        input_line="MICRO bnc 37500 41250",
        expected_tuple=(1, 14_025, 27_225, 1, 1),
        expected_headline="Eligible Micro=1, Bénéfice 27,225 €, TVA Services=1",
    ),
    GoldenVector(
        id="MICRO-G05",
        model="MICRO",
        description="Micro-BNC 50,000 € (decoupled zone: Micro-eligible=1, TVA Services=0)",
        cgi_ref="CGI Art. 102 ter & 293 B",
        input_line="MICRO bnc 50000 50000",
        expected_tuple=(1, 17_000, 33_000, 1, 0),
        expected_headline="Eligible Micro=1, Bénéfice 33,000 €, TVA Services=0",
    ),
    GoldenVector(
        id="MICRO-G06",
        model="MICRO",
        description="Micro-BIC Services 305 € (exact 305 € minimum abatement -> 0 € taxable)",
        cgi_ref="CGI Art. 50-0",
        input_line="MICRO bicService 305 305",
        expected_tuple=(1, 305, 0, 1, 1),
        expected_headline="Abattement 305 € (minimum floor), Bénéfice 0 €",
    ),
    GoldenVector(
        id="MICRO-G07",
        model="MICRO",
        description="Micro-BIC Services 200 € (abatement capped at CA so taxable >= 0)",
        cgi_ref="CGI Art. 50-0",
        input_line="MICRO bicService 200 200",
        expected_tuple=(1, 200, 0, 1, 1),
        expected_headline="Abattement 200 € (capped at CA), Bénéfice 0 €",
    ),
]


# =============================================================================
# 3. 10,000+ Randomized + Boundary-Stress Test Case Generators
# =============================================================================

@dataclass(frozen=True)
class TestCase:
    model: str
    params: tuple[Any, ...]
    line: str


def generate_ir_cases(rng: random.Random, target_count: int = 4_200) -> list[TestCase]:
    """Generate 4,000+ IR+DOM+CEHR households with dense stress around EVERY statutory boundary."""
    seen: set[tuple[int, str, str, int]] = set()
    cases: list[TestCase] = []

    def add(r: int, sit: str, dom: str, q_parts: int) -> None:
        r = max(0, min(2_000_000, int(r)))
        key = (r, sit, dom, q_parts)
        if key not in seen:
            seen.add(key)
            cases.append(TestCase("IR", key, f"IR {r} {sit} {dom} {q_parts}"))

    # 1. Dense statutory boundary stress points (exact boundaries + tight ±offsets)
    core_boundaries = [
        0, 11_600, 19_600, 29_579, 29_594, 29_595,
        84_577, 181_917, 250_000, 500_000, 1_000_000, 2_000_000,
    ]
    tight_offsets = [-10, -2, -1, 0, 1, 2, 10, 15]

    # Single 1p across all 3 domiciles around every core boundary
    for dom in ("metropole", "dom30Pct", "dom40Pct"):
        for b in core_boundaries:
            for d in tight_offsets:
                add(b + d, "celibataire", dom, 4)

    # Fine 1 € scan across the 29,570..29,605 décote/30% bracket collision window
    for r in range(29_570, 29_606):
        add(r, "celibataire", "metropole", 4)

    # Fine 1 € scan around DOM-30% & DOM-40% décote exit & cap thresholds for single 1p
    # DOM-30%: afterQF * 0.70 ≈ 1982.32 € => afterQF ≈ 2831.89 € => R ≈ 32,426 €
    for r in range(32_415, 32_440):
        add(r, "celibataire", "dom30Pct", 4)
    # DOM-40%: afterQF * 0.60 ≈ 1982.32 € => afterQF ≈ 3303.87 € => R ≈ 33,999 €
    for r in range(33_985, 34_015):
        add(r, "celibataire", "dom40Pct", 4)
    # DOM-30% cap (2,450 / 0.30 = 8,166.67 € -> R ≈ 50,209 €)
    for r in range(50_200, 50_220):
        add(r, "celibataire", "dom30Pct", 4)
    # DOM-40% cap (4,050 / 0.40 = 10,125 € -> R ≈ 56,737 €)
    for r in range(56_730, 56_750):
        add(r, "celibataire", "dom40Pct", 4)

    # Couple 2p & 3p around scaled statutory boundaries + décote exit + CEHR
    couple_boundaries = [
        0, 23_200, 59_158, 59_188, 60_000, 120_000,
        169_154, 250_000, 363_834, 500_000, 1_000_000, 2_000_000,
    ]
    for q in (8, 10, 12):
        for b in couple_boundaries:
            for d in (-1, 0, 1):
                add(b + d, "couple", "metropole", q)
    # Fine 1 € scan around couple 2p décote exit (~59,158..59,195 -> wait: 1483/0.4525 = 3277.35 €
    # For 2p: 2*(r-11600)*0.11 = 3277.35 => r = 26,497 => R = 52,994 €)
    for r in range(52_985, 53_005):
        add(r, "couple", "metropole", 8)

    # Parent isolé around 1st-child 4,262 € QF cap and extra children
    for q in (6, 8, 10, 12):
        for b in (11_600, 29_579, 50_000, 65_000, 80_000, 84_577, 181_917, 250_000, 500_000):
            for d in (-1, 0, 1):
                add(b + d, "parentIsole", "metropole", q)
                add(b + d, "parentIsole", "dom30Pct", q)

    # Edge-case qParts (including quarter-parts & qParts == 0 safety check)
    for r in (0, 25_000, 75_000, 200_000):
        add(r, "celibataire", "metropole", 0)
        for q in (4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 20, 24):
            add(r, "celibataire", "metropole", q)
            add(r, "couple", "metropole", max(8, q))

    # 2. Stratified random fuzzing across [0, 2,000,000], all sits, all domiciles, 1..6 parts
    sits = ("celibataire", "couple", "parentIsole")
    doms = ("metropole", "dom30Pct", "dom40Pct")
    income_bands = [
        (0, 15_000),
        (11_500, 35_000),
        (29_000, 90_000),
        (80_000, 200_000),
        (180_000, 550_000),
        (480_000, 1_100_000),
        (1_000_000, 2_000_000),
    ]

    while len(cases) < target_count:
        sit = rng.choice(sits)
        dom = rng.choice(doms)
        if sit == "couple":
            q_parts = rng.choice([8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24])
        elif sit == "parentIsole":
            q_parts = rng.choice([6, 7, 8, 9, 10, 12, 14, 16, 20, 24])
        else:
            q_parts = rng.choice([4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24])
        lo, hi = rng.choice(income_bands)
        r = rng.randint(lo, hi)
        add(r, sit, dom, q_parts)

    return cases


def generate_is_cases(rng: random.Random, target_count: int = 2_100) -> list[TestCase]:
    """Generate 2,000+ IS companies stress-testing 42,500 €, 7.63M € CSIS, and 10M € PME cliff."""
    seen: set[tuple[int, int, int]] = set()
    cases: list[TestCase] = []

    def add(benefice: int, ca: int, pme: int) -> None:
        benefice = max(0, min(5_000_000, int(benefice)))
        ca = max(0, min(50_000_000, int(ca)))
        key = (benefice, ca, int(bool(pme)))
        if key not in seen:
            seen.add(key)
            cases.append(TestCase("IS", key, f"IS {benefice} {ca} {key[2]}"))

    # Stress points around 42,500 € profit & 10,000,000 € CA & 7,630,000 € CSIS
    benef_points = [
        0, 1, 100, 42_498, 42_499, 42_500, 42_501, 42_502,
        50_000, 100_000, 500_000,
        3_051_998, 3_051_999, 3_052_000, 3_052_001, 3_052_004, 3_052_005,
        3_068_999, 3_069_000, 3_069_001,  # PME IS=763,000 € occurs at 42500*0.15 + (b-42500)*0.25 = 763000 => b=3,069,000!
        4_000_000, 5_000_000,
    ]
    ca_points = [
        0, 1, 500_000,
        7_629_999, 7_630_000, 7_630_001,
        9_999_998, 9_999_999, 10_000_000, 10_000_001, 10_000_002,
        20_000_000, 50_000_000,
    ]
    for b in benef_points:
        for ca in ca_points:
            for pme in (0, 1):
                add(b, ca, pme)

    # Stratified random fuzzing
    benef_bands = [(0, 45_000), (40_000, 150_000), (100_000, 1_000_000), (1_000_000, 5_000_000)]
    ca_bands = [(0, 2_000_000), (7_000_000, 11_000_000), (10_000_000, 50_000_000)]
    while len(cases) < target_count:
        blo, bhi = rng.choice(benef_bands)
        clo, chi = rng.choice(ca_bands)
        b = rng.randint(blo, bhi)
        ca = rng.randint(clo, chi)
        pme = rng.choice((0, 1))
        add(b, ca, pme)

    return cases


def generate_ifi_cases(rng: random.Random, target_count: int = 2_100) -> list[TestCase]:
    """Generate 2,000+ IFI estates stress-testing every statutory bracket & 1.3M..1.4M décote."""
    seen: set[int] = set()
    cases: list[TestCase] = []

    def add(p: int) -> None:
        p = max(0, min(20_000_000, int(p)))
        if p not in seen:
            seen.add(p)
            cases.append(TestCase("IFI", (p,), f"IFI {p}"))

    boundaries = [
        0, 800_000, 1_300_000, 1_300_001, 1_400_000,
        2_570_000, 5_000_000, 10_000_000, 20_000_000,
    ]
    offsets = [-10_000, -1_000, -100, -10, -2, -1, 0, 1, 2, 10, 100, 1_000, 10_000]
    for b in boundaries:
        for d in offsets:
            add(b + d)

    # Dense step sweep across the 1,300,000..1,400,000 décote zone (every 500 € + endpoints)
    for p in range(1_300_000, 1_400_001, 500):
        add(p)
        add(p + 1)

    # Stratified random fuzzing across [0, 20,000,000]
    bands = [
        (0, 850_000),
        (790_000, 1_310_000),
        (1_300_000, 1_410_000),
        (1_400_000, 2_600_000),
        (2_550_000, 5_100_000),
        (5_000_000, 10_100_000),
        (10_000_000, 20_000_000),
    ]
    while len(cases) < target_count:
        lo, hi = rng.choice(bands)
        add(rng.randint(lo, hi))

    return cases


def generate_micro_cases(rng: random.Random, target_count: int = 2_100) -> list[TestCase]:
    """Generate 2,000+ Micro-BIC/BNC + TVA cases stress-testing all 2026 thresholds."""
    seen: set[tuple[str, int, int]] = set()
    cases: list[TestCase] = []

    def add(act: str, ca_prev: int, ca_curr: int) -> None:
        ca_prev = max(0, min(300_000, int(ca_prev)))
        ca_curr = max(0, min(300_000, int(ca_curr)))
        key = (act, ca_prev, ca_curr)
        if key not in seen:
            seen.add(key)
            cases.append(TestCase("MICRO", key, f"MICRO {act} {ca_prev} {ca_curr}"))

    acts = ("bicVente", "bicService", "bicMeubleTourismeNonClasse", "bnc")
    # Every statutory threshold + abatement floor crossover points (305 / rate)
    thresholds = [
        0, 1, 200, 304, 305, 306,
        429, 430, 609, 610, 897, 898, 1_016, 1_017,
        15_000, 37_500, 41_250, 50_000, 83_600, 85_000, 93_500, 203_100, 250_000,
    ]
    for act in acts:
        for t in thresholds:
            for d in (-2, -1, 0, 1, 2):
                add(act, t + d, t + d)

    # Cross-year TVA N-1 base vs N majoré boundary combinations
    tva_pairs = [
        (37_500, 41_250), (37_500, 41_251), (37_501, 41_250), (37_501, 30_000),
        (85_000, 93_500), (85_000, 93_501), (85_001, 93_500), (85_001, 70_000),
        (15_000, 15_001), (15_001, 15_000), (83_600, 83_601), (203_100, 203_101),
    ]
    for act in acts:
        for cp, cc in tva_pairs:
            add(act, cp, cc)

    # Stratified random fuzzing (both same-year and cross-year CA)
    ca_bands = [
        (0, 1_500),
        (1_000, 20_000),
        (14_000, 45_000),
        (35_000, 100_000),
        (80_000, 220_000),
        (200_000, 300_000),
    ]
    while len(cases) < target_count:
        act = rng.choice(acts)
        lo, hi = rng.choice(ca_bands)
        ca_prev = rng.randint(lo, hi)
        if rng.random() < 0.55:
            ca_curr = ca_prev
        else:
            lo2, hi2 = rng.choice(ca_bands)
            ca_curr = rng.randint(lo2, hi2)
        add(act, ca_prev, ca_curr)

    return cases


# =============================================================================
# 4. Lean 4 Batch Evaluator Runner
# =============================================================================

def run_lean_batch(input_lines: list[str]) -> tuple[list[tuple[str, tuple[int, ...]]], float]:
    """Run all test cases in ONE batch through the real Lean 4 FuzzRunner."""
    payload = "\n".join(input_lines) + "\n"
    t0 = time.perf_counter()
    proc = subprocess.run(
        ["lake", "env", "lean", "--run", "ImpotsLean/Checks/FuzzRunner.lean"],
        cwd=str(LEAN_DIR),
        input=payload,
        capture_output=True,
        text=True,
        check=False,
        timeout=120,
    )
    elapsed = time.perf_counter() - t0
    if proc.returncode != 0:
        raise RuntimeError(
            f"Lean 4 FuzzRunner failed (exit {proc.returncode}):\n"
            f"STDERR:\n{proc.stderr}\nSTDOUT (tail):\n{proc.stdout[-500:]}"
        )

    out_lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
    if len(out_lines) != len(input_lines):
        raise RuntimeError(
            f"Line count mismatch: sent {len(input_lines)} cases, Lean returned {len(out_lines)} lines."
        )

    parsed: list[tuple[str, tuple[int, ...]]] = []
    for ln in out_lines:
        parts = ln.split()
        model = parts[0]
        nums = tuple(int(x) for x in parts[1:])
        parsed.append((model, nums))
    return parsed, elapsed


# =============================================================================
# 5. Automated Marginal-Rate & Cliff Discovery Scanner
# =============================================================================

def scan_extrema(
    cases: list[TestCase],
    lean_outputs: list[tuple[str, tuple[int, ...]]],
) -> dict[str, Any]:
    """Automatically scan all evaluated Lean 4 outputs for peak marginal rates & cliffs."""
    # --- IR scan ---
    ir_groups: dict[tuple[str, str, int], list[tuple[int, int, int]]] = {}
    for tc, (_, vals) in zip(cases, lean_outputs):
        if tc.model != "IR":
            continue
        r, sit, dom, q = tc.params
        if q == 0:
            continue
        net_ir = vals[5]
        total_ir_cehr = vals[7]
        ir_groups.setdefault((sit, dom, q), []).append((r, net_ir, total_ir_cehr))

    ir_peaks: list[dict[str, Any]] = []
    ir_1p_metro_decote_collision: dict[str, Any] | None = None
    ir_top_combined: dict[str, Any] | None = None
    ir_1p_11pct_amplified: dict[str, Any] | None = None

    for (sit, dom, q), pts in ir_groups.items():
        pts.sort(key=lambda x: x[0])
        for (r1, net1, tot1), (r2, net2, tot2) in zip(pts, pts[1:]):
            dr = r2 - r1
            if dr <= 0:
                continue
            # Total IR+CEHR marginal rate (in %)
            m_tot = Fraction(tot2 - tot1, dr)  # centimes per euro = percentage points!
            m_ir = Fraction(net2 - net1, dr)
            entry = {
                "situation": sit,
                "domicile": dom,
                "parts": float(Fraction(q, 4)),
                "r_from": r1,
                "r_to": r2,
                "delta_r_eur": dr,
                "delta_ir_centimes": net2 - net1,
                "delta_total_centimes": tot2 - tot1,
                "marginal_ir_pct": round(float(m_ir), 4),
                "marginal_ir_plus_cehr_pct": round(float(m_tot), 4),
            }
            ir_peaks.append(entry)

            # Specifically capture the 29,579 -> 29,594 décote/30% collision window (single 1p Métro)
            if sit == "celibataire" and dom == "metropole" and q == 4:
                if 29_579 <= r1 and r2 <= 29_595:
                    if ir_1p_metro_decote_collision is None or m_ir > Fraction(
                        ir_1p_metro_decote_collision["delta_ir_centimes"],
                        ir_1p_metro_decote_collision["delta_r_eur"],
                    ):
                        ir_1p_metro_decote_collision = entry
                if r1 >= 500_000 and dr >= 100:
                    if ir_top_combined is None or m_tot > Fraction(
                        ir_top_combined["delta_total_centimes"],
                        ir_top_combined["delta_r_eur"],
                    ):
                        ir_top_combined = entry
                if 19_600 <= r1 and r2 <= 29_579 and dr >= 10:
                    if ir_1p_11pct_amplified is None or m_ir > Fraction(
                        ir_1p_11pct_amplified["delta_ir_centimes"],
                        ir_1p_11pct_amplified["delta_r_eur"],
                    ):
                        ir_1p_11pct_amplified = entry

    # Also compute exact multi-euro 29,579 -> 29,594 collision directly from the evaluated points
    single_metro_map = {r: (net, tot) for (r, net, tot) in ir_groups.get(("celibataire", "metropole", 4), [])}
    ir_decote_window_summary = None
    if 29_579 in single_metro_map and 29_594 in single_metro_map:
        n1 = single_metro_map[29_579][0]
        n2 = single_metro_map[29_594][0]
        ir_decote_window_summary = {
            "r_from": 29_579,
            "r_to": 29_594,
            "delta_r_eur": 15,
            "tax_from_eur": f"{n1 / 100:.2f}",
            "tax_to_eur": f"{n2 / 100:.2f}",
            "delta_tax_centimes": n2 - n1,
            "effective_marginal_rate_pct": round(float(Fraction(n2 - n1, 15)), 4),
            "note": "30% bracket collides with active 45.25% décote -> 30% * 1.4525 = 43.575% effective rate!",
        }

    # Global max IR+CEHR marginal rate across all households (using delta_r >= 10 to avoid 1-centime rounding noise)
    ir_peaks_smooth = [e for e in ir_peaks if e["delta_r_eur"] >= 10]
    ir_max_overall = max(ir_peaks_smooth, key=lambda e: e["marginal_ir_plus_cehr_pct"])
    ir_dom30_decote_anomaly = max(
        [e for e in ir_peaks if e["domicile"] == "dom30Pct" and e["r_to"] <= 40_000 and e["delta_r_eur"] >= 10],
        key=lambda e: e["marginal_ir_pct"],
        default=None,
    )
    ir_max_ir_only_under_84k = max(
        [e for e in ir_peaks if e["r_to"] <= 84_577],
        key=lambda e: e["marginal_ir_pct"],
        default=ir_1p_metro_decote_collision,
    )

    # --- IS scan ---
    # 1) Turnover cliffs (fixed benefice, pme_flag, varying CA)
    is_by_benef: dict[tuple[int, int], list[tuple[int, int, int]]] = {}
    # 2) Profit marginal rates (fixed CA, pme_flag, varying benefice)
    is_by_ca: dict[tuple[int, int], list[tuple[int, int, int]]] = {}
    for tc, (_, vals) in zip(cases, lean_outputs):
        if tc.model != "IS":
            continue
        b, ca, pme = tc.params
        is_c, csis_c, tot_c = vals[1], vals[3], vals[4]
        is_by_benef.setdefault((b, pme), []).append((ca, is_c, tot_c))
        is_by_ca.setdefault((ca, pme), []).append((b, is_c, tot_c))

    is_ca_cliffs: list[dict[str, Any]] = []
    for (b, pme), pts in is_by_benef.items():
        pts.sort(key=lambda x: x[0])
        for (ca1, is1, tot1), (ca2, is2, tot2) in zip(pts, pts[1:]):
            dca = ca2 - ca1
            if dca > 0 and tot2 > tot1:
                m_ca = Fraction(tot2 - tot1, dca)
                is_ca_cliffs.append({
                    "benefice_eur": b,
                    "pme_ownership_flag": bool(pme),
                    "ca_from": ca1,
                    "ca_to": ca2,
                    "delta_ca_eur": dca,
                    "delta_is_eur": round((is2 - is1) / 100, 2),
                    "delta_total_eur": round((tot2 - tot1) / 100, 2),
                    "marginal_rate_on_ca_pct": round(float(m_ca), 2),
                })

    pme_10m_cliff = max(
        [c for c in is_ca_cliffs if c["ca_from"] <= 10_000_000 < c["ca_to"]],
        key=lambda c: c["marginal_rate_on_ca_pct"],
    )
    csis_763m_cliffs = [c for c in is_ca_cliffs if c["ca_from"] < 7_630_000 <= c["ca_to"]]
    csis_763m_cliff = max(csis_763m_cliffs, key=lambda c: c["marginal_rate_on_ca_pct"]) if csis_763m_cliffs else None

    is_profit_rates: list[dict[str, Any]] = []
    for (ca, pme), pts in is_by_ca.items():
        pts.sort(key=lambda x: x[0])
        for (b1, is1, tot1), (b2, is2, tot2) in zip(pts, pts[1:]):
            db = b2 - b1
            if db >= 100:
                m_tot = Fraction(tot2 - tot1, db)
                is_profit_rates.append({
                    "ca_eur": ca,
                    "pme_ownership_flag": bool(pme),
                    "benefice_from": b1,
                    "benefice_to": b2,
                    "marginal_total_on_profit_pct": round(float(m_tot), 4),
                })
    is_max_profit_rate = max(is_profit_rates, key=lambda x: x["marginal_total_on_profit_pct"])

    # --- IFI scan ---
    ifi_pts: list[tuple[int, int]] = []
    for tc, (_, vals) in zip(cases, lean_outputs):
        if tc.model != "IFI":
            continue
        (p,) = tc.params
        ifi_pts.append((p, vals[2]))  # exact ten-thousandths of a euro
    ifi_pts.sort(key=lambda x: x[0])

    ifi_entry_cliff = None
    ifi_decote_peak = None
    ifi_top_bracket = None
    for (p1, t1), (p2, t2) in zip(ifi_pts, ifi_pts[1:]):
        dp = p2 - p1
        if dp <= 0:
            continue
        # t is in 1/10,000 €, so (t2 - t1) / (dp * 100) is percentage!
        m_pct = Fraction(t2 - t1, dp * 100)
        rec = {
            "patrimoine_from": p1,
            "patrimoine_to": p2,
            "delta_patrimoine_eur": dp,
            "delta_ifi_eur": round(float(Fraction(t2 - t1, 10_000)), 4),
            "marginal_rate_pct": round(float(m_pct), 4),
        }
        if p1 <= 1_300_000 < p2:
            if ifi_entry_cliff is None or rec["marginal_rate_pct"] > ifi_entry_cliff["marginal_rate_pct"]:
                ifi_entry_cliff = rec
        elif 1_300_000 < p1 and p2 <= 1_400_000:
            if ifi_decote_peak is None or rec["marginal_rate_pct"] > ifi_decote_peak["marginal_rate_pct"]:
                ifi_decote_peak = rec
        elif p1 >= 10_000_000:
            if ifi_top_bracket is None or rec["marginal_rate_pct"] > ifi_top_bracket["marginal_rate_pct"]:
                ifi_top_bracket = rec

    # --- MICRO + TVA scan ---
    micro_same_year: dict[str, list[tuple[int, int, int, int]]] = {}
    for tc, (_, vals) in zip(cases, lean_outputs):
        if tc.model != "MICRO":
            continue
        act, cp, cc = tc.params
        if cp == cc:
            micro_same_year.setdefault(act, []).append((cp, vals[0], vals[3], vals[4]))

    micro_cliffs: list[dict[str, Any]] = []
    for act, pts in micro_same_year.items():
        pts.sort(key=lambda x: x[0])
        for (c1, e1, tb1, ts1), (c2, e2, tb2, ts2) in zip(pts, pts[1:]):
            if c2 - c1 == 1:
                if e1 == 1 and e2 == 0:
                    micro_cliffs.append({
                        "activity": act,
                        "cliff_type": "MICRO_REGIME_DISQUALIFICATION",
                        "ca_from": c1,
                        "ca_to": c2,
                    })
                if tb1 == 1 and tb2 == 0 and act == "bicVente":
                    micro_cliffs.append({
                        "activity": act,
                        "cliff_type": "TVA_FRANCHISE_BIENS_LOSS",
                        "ca_from": c1,
                        "ca_to": c2,
                    })
                if ts1 == 1 and ts2 == 0 and act == "bnc":
                    micro_cliffs.append({
                        "activity": act,
                        "cliff_type": "TVA_FRANCHISE_SERVICES_LOSS",
                        "ca_from": c1,
                        "ca_to": c2,
                    })

    # Also detect cross-year TVA majoré 1 € cliffs (caPrev at base, caCurr crossing majoré)
    micro_by_key = {(tc.params[0], tc.params[1], tc.params[2]): vals for tc, (_, vals) in zip(cases, lean_outputs) if tc.model == "MICRO"}
    for act, base_ca, maj_ca, idx, label in (
        ("bicVente", 85_000, 93_500, 3, "TVA_FRANCHISE_BIENS_MAJORE_LOSS"),
        ("bnc", 37_500, 41_250, 4, "TVA_FRANCHISE_SERVICES_MAJORE_LOSS"),
    ):
        v1 = micro_by_key.get((act, base_ca, maj_ca))
        v2 = micro_by_key.get((act, base_ca, maj_ca + 1))
        if v1 is not None and v2 is not None and v1[idx] == 1 and v2[idx] == 0:
            micro_cliffs.append({
                "activity": act,
                "cliff_type": label,
                "ca_prev": base_ca,
                "ca_curr_from": maj_ca,
                "ca_curr_to": maj_ca + 1,
            })

    return {
        "IR": {
            "decote_30pct_bracket_collision_window": ir_decote_window_summary,
            "peak_1eur_marginal_under_84577_eur": ir_max_ir_only_under_84k,
            "dom30_decote_exceeds_30pct_band": ir_dom30_decote_anomaly,
            "amplified_11pct_bracket_with_decote": ir_1p_11pct_amplified,
            "peak_combined_ir_plus_cehr": ir_max_overall,
            "single_top_combined_over_500k": ir_top_combined,
        },
        "IS": {
            "pme_10M_turnover_cliff": pme_10m_cliff,
            "csis_7_63M_turnover_cliff": csis_763m_cliff,
            "peak_profit_marginal_rate_with_csis": is_max_profit_rate,
        },
        "IFI": {
            "entry_cliff_1_3M": ifi_entry_cliff,
            "decote_marginal_inversion_1_3M_to_1_4M": ifi_decote_peak,
            "top_billionaire_bracket_over_10M": ifi_top_bracket,
            "decote_exceeds_top_bracket_by_pct_pts": round(
                ifi_decote_peak["marginal_rate_pct"] - ifi_top_bracket["marginal_rate_pct"], 4
            ) if (ifi_decote_peak and ifi_top_bracket) else None,
        },
        "MICRO_TVA": {
            "discovered_1_euro_disqualification_cliffs": micro_cliffs,
            "decoupled_micro_eligible_tva_liable_zones": {
                "services_and_bnc_eur": "41,251 € .. 83,600 € (42,350 € width)",
                "bic_vente_eur": "93,501 € .. 203,100 € (109,600 € width)",
            },
        },
    }


# =============================================================================
# 6. Main Verification Driver
# =============================================================================

def eval_reference(tc: TestCase) -> tuple[int, ...]:
    if tc.model == "IR":
        return ref_ir_eval(*tc.params)
    if tc.model == "IS":
        return ref_is_eval(*tc.params)
    if tc.model == "IFI":
        return ref_ifi_eval(*tc.params)
    if tc.model == "MICRO":
        return ref_micro_eval(*tc.params)
    raise ValueError(f"Unknown model: {tc.model}")


def max_centime_delta(model: str, lean_vals: tuple[int, ...], ref_vals: tuple[int, ...]) -> float:
    """Return worst-case monetary discrepancy in centimes between Lean and Python reference."""
    if lean_vals == ref_vals:
        return 0.0
    if model == "IR":
        return float(max(abs(a - b) for a, b in zip(lean_vals, ref_vals)))
    if model == "IS":
        # Indices 1..4 are in centimes; index 0 is 0/1 flag
        deltas = [abs(lean_vals[i] - ref_vals[i]) for i in range(1, 5)]
        if lean_vals[0] != ref_vals[0]:
            deltas.append(10**9)
        return float(max(deltas))
    if model == "IFI":
        # Indices 0..2 are ten-thousandths of a euro (1/100 of a centime); index 3 is centimes
        d10k = max(abs(lean_vals[i] - ref_vals[i]) / 100.0 for i in range(3))
        dc = float(abs(lean_vals[3] - ref_vals[3]))
        return max(d10k, dc)
    if model == "MICRO":
        # Indices 1..2 are euros -> × 100 centimes; flags are 0/1
        deltas = [abs(lean_vals[1] - ref_vals[1]) * 100, abs(lean_vals[2] - ref_vals[2]) * 100]
        if any(lean_vals[i] != ref_vals[i] for i in (0, 3, 4)):
            deltas.append(10**9)
        return float(max(deltas))
    return float("inf")


def main() -> int:
    rng = random.Random(RNG_SEED)

    # 1. Generate 10,000+ differential test cases
    ir_cases = generate_ir_cases(rng, target_count=4_200)
    is_cases = generate_is_cases(rng, target_count=2_100)
    ifi_cases = generate_ifi_cases(rng, target_count=2_100)
    micro_cases = generate_micro_cases(rng, target_count=2_100)
    fuzz_cases = ir_cases + is_cases + ifi_cases + micro_cases

    # Combine golden vectors + 10,500 fuzz cases into ONE batch call to Lean 4
    all_lines = [gv.input_line for gv in GOLDEN_VECTORS] + [tc.line for tc in fuzz_cases]
    n_golden = len(GOLDEN_VECTORS)
    n_fuzz = len(fuzz_cases)

    print(f"=== ImpotsLean Differential Verification ===")
    print(f"Golden test vectors: {n_golden}")
    print(f"Fuzz + boundary cases: {n_fuzz:,} "
          f"(IR={len(ir_cases):,}, IS={len(is_cases):,}, IFI={len(ifi_cases):,}, MICRO={len(micro_cases):,})")
    print(f"Total Lean 4 evaluations in batch: {len(all_lines):,}")
    print("Running Lean 4 evaluator (lake env lean --run ImpotsLean/Checks/FuzzRunner.lean)...")

    lean_all, lean_elapsed = run_lean_batch(all_lines)
    lean_golden = lean_all[:n_golden]
    lean_fuzz = lean_all[n_golden:]
    print(f"Lean 4 evaluated {len(all_lines):,} cases in {lean_elapsed:.2f}s "
          f"({len(all_lines) / lean_elapsed:,.0f} cases/s).")

    # 2. Verify Golden Test Vectors against BOTH Lean 4 AND Python reference
    golden_results: list[dict[str, Any]] = []
    golden_mismatches = 0
    for gv, (l_model, l_vals) in zip(GOLDEN_VECTORS, lean_golden):
        # Parse golden line to also check Python reference
        toks = gv.input_line.split()
        if gv.model == "IR":
            ref_vals = ref_ir_eval(int(toks[1]), toks[2], toks[3], int(toks[4]))
        elif gv.model == "IS":
            ref_vals = ref_is_eval(int(toks[1]), int(toks[2]), int(toks[3]))
        elif gv.model == "IFI":
            ref_vals = ref_ifi_eval(int(toks[1]))
        else:
            ca_prev = int(toks[2])
            ca_curr = int(toks[3]) if len(toks) > 3 else ca_prev
            ref_vals = ref_micro_eval(toks[1], ca_prev, ca_curr)

        ok_lean = (l_model == gv.model and l_vals == gv.expected_tuple)
        ok_ref = (ref_vals == gv.expected_tuple)
        passed = ok_lean and ok_ref
        if not passed:
            golden_mismatches += 1
        golden_results.append({
            "id": gv.id,
            "model": gv.model,
            "cgi_ref": gv.cgi_ref,
            "description": gv.description,
            "input": gv.input_line,
            "expected": list(gv.expected_tuple),
            "lean_output": list(l_vals),
            "python_ref_output": list(ref_vals),
            "headline": gv.expected_headline,
            "passed": passed,
        })

    # 3. Verify all 10,500 fuzz cases (Lean 4 vs exact Python Fraction/Decimal reference)
    model_stats: dict[str, dict[str, Any]] = {
        m: {"total": 0, "exact_matches": 0, "discrepancies": 0, "max_centime_discrepancy": 0.0}
        for m in ("IR", "IS", "IFI", "MICRO")
    }
    mismatches: list[dict[str, Any]] = []
    max_centime_err = 0.0

    for tc, (l_model, l_vals) in zip(fuzz_cases, lean_fuzz):
        ref_vals = eval_reference(tc)
        st = model_stats[tc.model]
        st["total"] += 1
        if l_model == tc.model and l_vals == ref_vals:
            st["exact_matches"] += 1
        else:
            st["discrepancies"] += 1
            delta = max_centime_delta(tc.model, l_vals, ref_vals)
            st["max_centime_discrepancy"] = max(st["max_centime_discrepancy"], delta)
            max_centime_err = max(max_centime_err, delta)
            if len(mismatches) < 25:
                mismatches.append({
                    "model": tc.model,
                    "input": tc.line,
                    "lean_output": list(l_vals),
                    "python_ref_output": list(ref_vals),
                    "centime_delta": delta,
                })

    total_exact_fuzz = sum(st["exact_matches"] for st in model_stats.values())
    total_discrepancies_fuzz = sum(st["discrepancies"] for st in model_stats.values())
    total_cases_all = n_golden + n_fuzz
    total_exact_all = (n_golden - golden_mismatches) + total_exact_fuzz
    total_discrepancies_all = golden_mismatches + total_discrepancies_fuzz

    # 4. Scan for peak marginal tax rates and cliffs
    extrema = scan_extrema(fuzz_cases, lean_fuzz)

    # 5. Save structured JSON report
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    report = {
        "meta": {
            "rng_seed": RNG_SEED,
            "lean_evaluator": "lake env lean --run ImpotsLean/Checks/FuzzRunner.lean",
            "reference_engine": "Independent Python 3 exact fractions.Fraction / decimal.Decimal CGI 2026 implementation",
            "lean_eval_seconds": round(lean_elapsed, 3),
            "throughput_cases_per_sec": round(len(all_lines) / lean_elapsed, 1),
        },
        "summary": {
            "total_cases": total_cases_all,
            "fuzz_cases": n_fuzz,
            "golden_vectors": n_golden,
            "exact_agreement_count": total_exact_all,
            "exact_agreement_rate_pct": round(100.0 * total_exact_all / total_cases_all, 6),
            "discrepancy_count": total_discrepancies_all,
            "max_centime_discrepancy": max_centime_err,
            "status": "PASS" if total_discrepancies_all == 0 else "FAIL",
        },
        "by_model": model_stats,
        "golden_test_vectors": golden_results,
        "discovered_extrema": extrema,
        "mismatches_sample": mismatches,
    }

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    # 6. Print crisp terminal summary
    print("\n=== Differential Verification Results ===")
    for m, st in model_stats.items():
        print(
            f"  [{m:5s}] {st['exact_matches']:,} / {st['total']:,} exact matches "
            f"(discrepancies: {st['discrepancies']}, max_delta: {st['max_centime_discrepancy']:.4f} centimes)"
        )
    print(f"  [GOLD ] {n_golden - golden_mismatches} / {n_golden} official 2026 barème golden vectors PASSED")
    print(
        f"  [TOTAL] {total_exact_all:,} / {total_cases_all:,} "
        f"({report['summary']['exact_agreement_rate_pct']:.4f}%) | "
        f"Max centime discrepancy: {max_centime_err:.4f} c"
    )

    print("\n=== Automatically Discovered Marginal-Rate Extrema & Cliffs ===")
    ir_win = extrema["IR"]["decote_30pct_bracket_collision_window"]
    if ir_win:
        print(
            f"  IR Décote/30% collision: {ir_win['r_from']:,} € -> {ir_win['r_to']:,} € "
            f"(+{ir_win['delta_tax_centimes']/100:.2f} € on +{ir_win['delta_r_eur']} € = "
            f"{ir_win['effective_marginal_rate_pct']:.2f}%)"
        )
    print(
        f"  IR + CEHR peak marginal: {extrema['IR']['peak_combined_ir_plus_cehr']['marginal_ir_plus_cehr_pct']:.2f}% "
        f"({extrema['IR']['peak_combined_ir_plus_cehr']['situation']}, "
        f"{extrema['IR']['peak_combined_ir_plus_cehr']['r_from']:,} -> "
        f"{extrema['IR']['peak_combined_ir_plus_cehr']['r_to']:,} €)"
    )
    pme_c = extrema["IS"]["pme_10M_turnover_cliff"]
    print(
        f"  IS PME 10M € CA cliff:   {pme_c['ca_from']:,} -> {pme_c['ca_to']:,} € CA "
        f"(+{pme_c['delta_is_eur']:,.2f} € IS = {pme_c['marginal_rate_on_ca_pct']:,.2f}% marginal on CA!)"
    )
    if extrema["IS"]["csis_7_63M_turnover_cliff"]:
        csis_c = extrema["IS"]["csis_7_63M_turnover_cliff"]
        print(
            f"  IS CSIS 7.63M € cliff:   {csis_c['ca_from']:,} -> {csis_c['ca_to']:,} € CA "
            f"(+{csis_c['delta_total_eur']:,.2f} € CSIS = {csis_c['marginal_rate_on_ca_pct']:,.2f}% marginal on CA!)"
        )
    print(
        f"  IS Peak profit rate:     {extrema['IS']['peak_profit_marginal_rate_with_csis']['marginal_total_on_profit_pct']:.3f}% "
        f"(25% IS × 1.033 CSIS)"
    )
    ifi_e = extrema["IFI"]["entry_cliff_1_3M"]
    ifi_d = extrema["IFI"]["decote_marginal_inversion_1_3M_to_1_4M"]
    ifi_t = extrema["IFI"]["top_billionaire_bracket_over_10M"]
    print(
        f"  IFI 1.3M € entry cliff:  {ifi_e['patrimoine_from']:,} -> {ifi_e['patrimoine_to']:,} € "
        f"(+{ifi_e['delta_ifi_eur']:,.4f} € = {ifi_e['marginal_rate_pct']:,.2f}% marginal!)"
    )
    print(
        f"  IFI Décote inversion:    {ifi_d['marginal_rate_pct']:.2f}% (1.3M..1.4M €) vs "
        f"{ifi_t['marginal_rate_pct']:.2f}% (>10M € billionaire bracket!)"
    )
    print(
        f"  Micro/TVA 1 € cliffs:    {len(extrema['MICRO_TVA']['discovered_1_euro_disqualification_cliffs'])} "
        f"exact statutory disqualification cliffs detected"
    )
    print(f"\nReport written to: {REPORT_PATH}")

    if total_discrepancies_all > 0:
        print(f"\nERROR: Found {total_discrepancies_all} discrepancies!", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
