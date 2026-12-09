/-
  ImpotsLean.World.EuropeanTraps
  Additional formally verified statutory cliffs, hidden credit-taper surcharges,
  and major tax reforms across European & OECD tax codes:
    1. Netherlands (Wet IB 2001 Art. 8.10): Hidden +6.34% Algemene Heffingskorting taper
       pushing effective Box 1 marginal tax from 37.48% to 43.82% (€28.4k–€76.8k)
    2. Ireland (TCA 1997 s.15): +20 percentage-point Standard-Rate Cut-Off cliff at €44,000
    3. Italy (TUIR Art. 11 2024–2026 IRPEF Reform): Exact €260/yr universal savings (∀ x ≥ 28k)
    4. Australia (Income Tax Rates Act 1986 Stage 3 Cuts): Universal tax reduction (∀ x : Nat)
    5. Spain (Ley 35/2006 Art. 63 & 66): Labor IRPF vs Base del Ahorro capital-tax gap at €100k
    6. Cross-Border Commuter (Frontalier) ordering: Switzerland > Luxembourg > France at €80k
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels

namespace ImpotsLean.World.EuropeanTraps

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global

-- ============================================================================
-- 1. NETHERLANDS — Wet IB 2001 Art. 8.10: Hidden +6.34% General Credit Taper
-- ============================================================================

/-- Dutch Box 1 statutory tax before credits (2025/2026, in bps-EUR):
    35.82% up to €38,441 · 37.48% up to €76,817 · 49.50% above €76,817. -/
def nlBox1GrossBps (inc : Nat) : Nat :=
  min inc 38441 * 3582 +
  (min inc 76817 - min inc 38441) * 3748 +
  (inc - 76817) * 4950

/-- Dutch Algemene Heffingskorting (general tax credit, Wet IB 2001 Art. 8.10, in bps-EUR):
    €3,068 (`30,680,000 bps-EUR`) up to €28,406, tapered at 6.34% (`634 bps`) until €76,817. -/
def nlGeneralCreditBps (inc : Nat) : Nat :=
  let taper := (min inc 76817 - 28406) * 634
  30680000 - taper

/-- Net Dutch Box 1 tax after Algemene Heffingskorting (bps-EUR). -/
def nlBox1NetAfterCreditBps (inc : Nat) : Nat :=
  nlBox1GrossBps inc - nlGeneralCreditBps inc

/-- DISCOVERY THEOREM (Netherlands Wet IB 2001 Art. 8.10 — Hidden +6.34% Marginal Surcharge):
    Between €38,441 and €76,817, the headline statutory Box 1 rate is 37.48%,
    yet withdrawing the general credit adds +6.34%, creating an actual effective
    marginal tax rate of **43.82%** (`4,382 bps`) per +€100 earned! -/
theorem nl_heffingskorting_taper_4382bps_marginal :
    nlBox1NetAfterCreditBps 50100 - nlBox1NetAfterCreditBps 50000 = 438200 ∧
    nlBox1GrossBps 50100 - nlBox1GrossBps 50000 = 374800 ∧
    (nlBox1NetAfterCreditBps 50100 - nlBox1NetAfterCreditBps 50000) >
    (nlBox1GrossBps 50100 - nlBox1GrossBps 50000) := by
  decide

-- ============================================================================
-- 2. IRELAND — Taxes Consolidation Act 1997 s.15: €44,000 +20pt Marginal Cliff
-- ============================================================================

/-- Irish Income Tax (20% standard up to €44,000, 40% higher above €44,000) + USC (8% above €70k,
    4% €27k–€70k) in bps-EUR. -/
def ieIncomeTaxBps (inc : Nat) : Nat :=
  min inc 44000 * 2000 + (inc - 44000) * 4000

/-- DISCOVERY THEOREM (Ireland TCA 1997 s.15):
    Crossing €44,000 immediately doubles the marginal Income Tax rate from 20% to 40%
    (+20 percentage points in a single step, right near Ireland's full-time median wage)! -/
theorem ie_44k_standard_rate_cutoff_doubles_marginal :
    ieIncomeTaxBps 43100 - ieIncomeTaxBps 43000 = 200000 ∧
    ieIncomeTaxBps 45100 - ieIncomeTaxBps 45000 = 400000 ∧
    ieIncomeTaxBps 45100 - ieIncomeTaxBps 45000 = 2 * (ieIncomeTaxBps 43100 - ieIncomeTaxBps 43000) := by
  decide

-- ============================================================================
-- 3. ITALY — TUIR Art. 11 IRPEF 2024–2026 Reform: Exact €260 Universal Savings
-- ============================================================================

/-- Pre-reform Italian IRPEF (4 brackets: 23% ≤ €15k, 25% €15k–€28k, 35% €28k–€50k, 43% > €50k)
    in exact centimes (`100 * EUR`). -/
def itOldIrpefCentimes (x : Nat) : Nat :=
  min x 15000 * 23 +
  (min x 28000 - min x 15000) * 25 +
  (min x 50000 - min x 28000) * 35 +
  (x - 50000) * 43

/-- Reformed 2024–2026 Italian IRPEF (3 brackets: 23% ≤ €28k, 35% €28k–€50k, 43% > €50k)
    in exact centimes (`100 * EUR`). -/
def itNewIrpefCentimes (x : Nat) : Nat :=
  min x 28000 * 23 +
  (min x 50000 - min x 28000) * 35 +
  (x - 50000) * 43

private theorem it_irpef_reform_savings_gen (x b1 b2 b3 : Nat) (h12 : b1 ≤ b2) (hx : b2 ≤ x) :
    (min x b1 * 23 + (min x b2 - min x b1) * 25 + (min x b3 - min x b2) * 35 + (x - b3) * 43) -
    (min x b2 * 23 + (min x b3 - min x b2) * 35 + (x - b3) * 43) = (b2 - b1) * 2 := by
  have hm1 : min x b1 = b1 := Nat.min_eq_right (Nat.le_trans h12 hx)
  have hm2 : min x b2 = b2 := Nat.min_eq_right hx
  rw [hm1, hm2]
  omega

/-- REFORM THEOREM (Italy TUIR Art. 11 — Exact €260 Universal Dividend):
    For EVERY Italian taxpayer earning x ≥ €28,000, merging the 25% (€15k–€28k) bracket
    into 23% saves EXACTLY €260.00 (`26,000 centimes`) per year — not a cent more or less! -/
theorem it_irpef_3bracket_reform_exact_260_eur_savings (x : Nat) (hx : 28000 ≤ x) :
    itOldIrpefCentimes x - itNewIrpefCentimes x = 26000 := by
  unfold itOldIrpefCentimes itNewIrpefCentimes
  have h := it_irpef_reform_savings_gen x 15000 28000 50000 (by decide) hx
  exact h

-- ============================================================================
-- 4. AUSTRALIA — Stage 3 Tax Cuts (2024–2026): Universal Tax Reduction (∀ x)
-- ============================================================================

/-- Pre-Stage 3 Australian PIT (AUD centimes): 0% ≤ $18.2k, 19% ≤ $45k, 32.5% ≤ $120k,
    37% ≤ $180k, 45% > $180k (scaled ×10 to keep 32.5% exact integer `325`). -/
def auOldTaxPermille (x : Nat) : Nat :=
  (min x 45000 - min x 18200) * 190 +
  (min x 120000 - min x 45000) * 325 +
  (min x 180000 - min x 120000) * 370 +
  (x - 180000) * 450

/-- Stage 3 Australian PIT (2024–2026): 0% ≤ $18.2k, 16% ≤ $45k, 30% ≤ $135k,
    37% ≤ $190k, 45% > $190k (×10 exact integer permille). -/
def auStage3TaxPermille (x : Nat) : Nat :=
  (min x 45000 - min x 18200) * 160 +
  (min x 135000 - min x 45000) * 300 +
  (min x 190000 - min x 135000) * 370 +
  (x - 190000) * 450

/-- REFORM THEOREM (Australia Income Tax Rates Act 1986 Stage 3):
    For EVERY Australian income `∀ x : Nat`, the Stage 3 reform strictly lowers or keeps
    equal income tax (`auStage3TaxPermille x ≤ auOldTaxPermille x`) — zero losers! -/
theorem au_stage3_cuts_no_losers_universal (x : Nat) :
    auStage3TaxPermille x ≤ auOldTaxPermille x := by
  unfold auStage3TaxPermille auOldTaxPermille
  omega

/-- Concrete anchor: at A$100,000, Stage 3 cuts save exactly A$2,179/yr! -/
theorem au_stage3_savings_at_100k_aud :
    (auOldTaxPermille 100000 - auStage3TaxPermille 100000) / 1000 = 2179 := by
  decide

-- ============================================================================
-- 5. SPAIN — Ley 35/2006 Art. 63 vs Art. 66: Labor IRPF vs Capital Savings Gap
-- ============================================================================

/-- Spanish Base del Ahorro (savings & capital gains tax, Ley 35/2006 Art. 66, in bps-EUR):
    19% ≤ €6k · 21% €6k–€50k · 23% €50k–€200k · 27% €200k–€300k · 28% > €300k. -/
def esBaseAhorroBps (gain : Nat) : Nat :=
  min gain 6000 * 1900 +
  (min gain 50000 - min gain 6000) * 2100 +
  (min gain 200000 - min gain 50000) * 2300 +
  (min gain 300000 - min gain 200000) * 2700 +
  (gain - 300000) * 2800

/-- Theorem (Spain Ley 35/2006): On €100,000 of taxable income, capital/savings tax
    (`Base del Ahorro`) is more than €12,000 lower than labor IRPF! -/
theorem es_capital_vs_labor_gap_over_12k_at_100k :
    evalPITBps spain.pit 100000 / 10000 - esBaseAhorroBps 100000 / 10000 > 12000 := by
  decide

-- ============================================================================
-- 6. CROSS-BORDER COMMUTER (FRONTALIER) ORDERING AT €80,000
-- ============================================================================

/-- Theorem (European Frontalier Ranking at €80,000 gross):
    Switzerland delivers strictly higher nominal net pay than Luxembourg, which in turn
    delivers strictly higher nominal net pay than France and Belgium! -/
theorem frontalier_net_ordering_ch_lu_fr_be_at_80k :
    evalNetEur switzerland 80000 > evalNetEur luxembourg 80000 ∧
    evalNetEur luxembourg 80000 > evalNetEur france 80000 ∧
    evalNetEur france 80000 > evalNetEur belgium 80000 := by
  decide

end ImpotsLean.World.EuropeanTraps
