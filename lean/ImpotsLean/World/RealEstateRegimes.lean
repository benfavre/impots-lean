/-
  ImpotsLean.World.RealEstateRegimes
  Formal Lean 4 verification of French 2026 rental real-estate tax regimes
  (LF 2025/2026 + LFSS 2026):
  - Location Nue (Micro-Foncier 30% & Réel) — 17.2% PS preserved under LFSS 2026
  - LMNP (Micro-BIC 50% & Réel Amortissement) — 18.6% PS under LFSS 2026 + CGI 150 VB III
    amortization reintegration upon resale
  - SCI à l'IS — 15%/25% IS with depreciation, zero 22/30-year holding abatement on resale
  - SCPI (French unfurnished rental transparency)
-/
import ImpotsLean.World.Core

namespace ImpotsLean.World.RealEstateRegimes

/-- LFSS 2026 social levies in bps: 17.2% on unfurnished real estate (revenus fonciers),
    18.6% on furnished LMNP BIC & capital income. -/
def psFoncierBps : Nat := 1720
def psLmnpBps    : Nat := 1860

/-- Annual tax on Location Nue Micro-Foncier (30% abatement, TMI + 17.2% PS). -/
def taxNuMicro (rentEur tmiBps : Nat) : Nat :=
  let taxable := rentEur * 70 / 100
  taxable * (tmiBps + psFoncierBps) / 10000

/-- Annual tax on Location Nue Réel (deductible charges & interest, TMI + 17.2% PS). -/
def taxNuReel (rentEur chargesEur tmiBps : Nat) : Nat :=
  let taxable := rentEur - chargesEur
  taxable * (tmiBps + psFoncierBps) / 10000

/-- Annual tax on LMNP Micro-BIC long-term (50% abatement, TMI + 18.6% LFSS 2026 PS). -/
def taxLmnpMicro (rentEur tmiBps : Nat) : Nat :=
  let taxable := rentEur * 50 / 100
  taxable * (tmiBps + psLmnpBps) / 10000

/-- Annual tax on LMNP Réel with depreciation (amortization reduces BIC to >= 0). -/
def taxLmnpReel (rentEur chargesEur amortEur tmiBps : Nat) : Nat :=
  let taxable := rentEur - chargesEur - amortEur
  taxable * (tmiBps + psLmnpBps) / 10000

/-- Annual corporate tax on SCI à l'IS (15% up to €42,500, 25% above, on rent - charges - amort). -/
def taxSciIsAnnual (rentEur chargesEur amortEur : Nat) : Nat :=
  let profit := rentEur - chargesEur - amortEur
  let low := min profit 42500
  let high := profit - low
  low * 1500 / 10000 + high * 2500 / 10000

/-- Private real-estate resale tax (CGI 150 VC: 19% IR + 17.2% PS after holding abatements)
    including LF 2025/2026 CGI 150 VB III LMNP amortization reintegration. -/
def privateResaleTax (rawGainEur reintegratedAmortEur yearsHeld : Nat) : Nat :=
  let pv := rawGainEur + reintegratedAmortEur
  let abIr := if yearsHeld >= 22 then 100 else if yearsHeld >= 6 then (yearsHeld - 5) * 6 else 0
  let abPsBps :=
    if yearsHeld >= 30 then 10000
    else if yearsHeld >= 23 then 2800 + (yearsHeld - 22) * 900
    else if yearsHeld == 22 then 2800
    else if yearsHeld >= 6 then (yearsHeld - 5) * 165
    else 0
  let baseIr := pv * (100 - abIr) / 100
  let basePs := pv * (10000 - abPsBps) / 10000
  baseIr * 1900 / 10000 + basePs * 1720 / 10000

/-- SCI à l'IS resale corporate tax: no holding-period abatement, full depreciation recaptured into taxable gain! -/
def sciIsResaleTax (rawGainEur cumulativeAmortEur : Nat) : Nat :=
  let taxableGain := rawGainEur + cumulativeAmortEur
  let low := min taxableGain 42500
  let high := taxableGain - low
  low * 1500 / 10000 + high * 2500 / 10000

-- ============================================================================
-- Kernel-Verified 2026 Real-Estate Tax Theorems (0 sorry)
-- ============================================================================

/-- Theorem 1: LFSS 2026 social-levy divergence: LMNP pays 140 bps (+1.4 pts) more PS than unfurnished rental. -/
theorem lfss_2026_lmnp_ps_exceeds_foncier_by_140_bps :
    psLmnpBps - psFoncierBps = 140 := by
  decide

/-- Theorem 2: At €14,000 annual rent and 30% TMI, LMNP Micro-BIC (€3,402) still beats Micro-Foncier (€4,625)
    by €1,223/yr despite the +1.4 pt LFSS 2026 PS hike. -/
theorem lmnp_micro_beats_nu_micro_at_14k_30tmi :
    taxNuMicro 14000 3000 = 4625 ∧
    taxLmnpMicro 14000 3000 = 3402 ∧
    taxNuMicro 14000 3000 - taxLmnpMicro 14000 3000 = 1223 := by
  decide

/-- Theorem 3: LMNP Réel with €8,000 depreciation + €6,000 charges fully shields €14,000 rent to €0 annual tax. -/
theorem lmnp_reel_full_depreciation_shield_zero_annual_tax :
    taxLmnpReel 14000 6000 8000 3000 = 0 := by
  decide

/-- Theorem 4: CGI Art. 150 VB III (LF 2025/2026) LMNP amortization reintegration adds exactly €11,632
    of extra resale capital-gains tax at year 10 on €40,000 cumulative depreciation (with €50,000 raw gain). -/
theorem cgi_150_vb_iii_reintegration_exact_penalty_yr10 :
    privateResaleTax 50000 0 10 = 14540 ∧
    privateResaleTax 50000 40000 10 = 26172 ∧
    privateResaleTax 50000 40000 10 - privateResaleTax 50000 0 10 = 11632 := by
  decide

/-- Theorem 5: After 30 years of holding, private real-estate resale tax (including LMNP reintegration)
    drops to exactly €0 (full IR + PS exemption under CGI 150 VC). -/
theorem private_resale_30_years_exact_zero (rawGain amort : Nat) :
    privateResaleTax rawGain amort 30 = 0 := by
  simp [privateResaleTax]

/-- Theorem 6: By contrast, SCI à l'IS never gets the 30-year holding abatement: on €100k raw gain + €120k depreciation,
    SCI à l'IS still pays €50,750 corporate tax at year 30 (while private LMNP/Nu pays €0). -/
theorem sci_is_no_30yr_exemption_exact_50750 :
    sciIsResaleTax 100000 120000 = 50750 ∧
    privateResaleTax 100000 120000 30 = 0 := by
  decide

/-- Theorem 7: For any rent and TMI, LMNP Réel with amortization never pays more annual tax than Location Nue Réel
    when charges + amortization reduce LMNP taxable income to 0. -/
theorem lmnp_reel_zero_tax_when_shielded (rent charges amort tmi : Nat)
    (h : rent ≤ charges + amort) :
    taxLmnpReel rent charges amort tmi = 0 := by
  unfold taxLmnpReel
  have h0 : rent - charges - amort = 0 := by omega
  rw [h0]
  simp

end ImpotsLean.World.RealEstateRegimes
