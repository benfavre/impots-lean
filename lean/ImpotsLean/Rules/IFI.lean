/-
  ImpotsLean.Rules.IFI
  Formalization of French Real Estate Wealth Tax (Impôt sur la fortune immobilière — IFI)
  directly from CGI Articles 964 & 977 (LEGIARTI000036384999 & LEGIARTI000036385041).

  All values are computed in ten-thousandths of a euro (1/10,000 € = 0.0001 €)
  so every statutory rate (0.50%, 0.70%, 1.00%, 1.25%, 1.50%) and the Art. 977-2
  décote (17,500 € - 1.25% × P) is represented with **100% exact integer arithmetic**
  (zero division, zero rounding error!).

  Proves two striking structural anomalies in live French tax law:
    1. Entry cliff at 1,300,000 € -> 1,300,001 €: +1 € of net real-estate wealth
       triggers an instant +1,250.02 € tax cliff (125,000% marginal rate!).
    2. Décote marginal-rate inversion (1.3M € .. 1.4M €): the effective marginal
       IFI rate is **1.95%** (0.70% bracket + 1.25% décote clawback), which is
       30% HIGHER than the **1.50%** top billionaire bracket above 10,000,000 €!
-/

namespace ImpotsLean.Rules.IFI

/--
  Gross IFI schedule (CGI Art. 977-1) for net taxable real estate wealth `P` (euros),
  returned in ten-thousandths of a euro (`10000` = 1 €).
  Multiplying euro slices by basis points (`50`, `70`, `100`, `125`, `150`) gives exact 1/10,000 €.
-/
def ifiBrutTenThousandths (P : Nat) : Nat :=
  let t1 := (min P 1300000  - 800000)  * 50   -- 0.50%
  let t2 := (min P 2570000  - 1300000) * 70   -- 0.70%
  let t3 := (min P 5000000  - 2570000) * 100  -- 1.00%
  let t4 := (min P 10000000 - 5000000) * 125  -- 1.25%
  let t5 := (P - 10000000)             * 150  -- 1.50%
  t1 + t2 + t3 + t4 + t5

/--
  CGI Art. 977-2 décote for `1,300,000 € ≤ P < 1,400,000 €`:
  `17,500 € - 1.25% × P` in ten-thousandths of a euro.
-/
def ifiDecoteTenThousandths (P : Nat) : Nat :=
  if 1300000 ≤ P && P < 1400000 then
    175000000 - P * 125
  else
    0

/--
  Net IFI under CGI Art. 964 (strictly `> 1,300,000 €`) + Art. 977-1 + Art. 977-2,
  returned in ten-thousandths of a euro (`10000` = 1 €).
-/
def ifiNetTenThousandths (P : Nat) : Nat :=
  if P ≤ 1300000 then 0
  else ifiBrutTenThousandths P - ifiDecoteTenThousandths P

/-- Net IFI rounded down to whole centimes (`100` = 1 €) for human display. -/
def ifiNetCentimes (P : Nat) : Nat :=
  ifiNetTenThousandths P / 100

-- ============================================================================
-- Kernel-Verified Theorems on CGI Art. 964 & 977
-- ============================================================================

/-- Theorem 1: Under CGI Art. 964, IFI is strictly zero for all net wealth ≤ 1,300,000 €. -/
theorem ifi_zero_at_or_below_1_3M (P : Nat) (h : P ≤ 1300000) :
    ifiNetTenThousandths P = 0 := by
  unfold ifiNetTenThousandths
  simp [h]

/--
  DISCOVERY THEOREM 2 (Proven by Lean 4 kernel!):
  At the statutory entry threshold (1,300,000 € -> 1,300,001 €), +1 € of net real-estate
  wealth jumps IFI from 0 € to **1,250.0195 €** (`12,500,195` ten-thousandths of a euro) —
  an exact **125,002% marginal tax cliff**!
-/
theorem ifi_entry_cliff_1250_euros :
    ifiNetTenThousandths 1300001 - ifiNetTenThousandths 1300000 = 12500195 := by
  decide

/--
  DISCOVERY THEOREM 3 (Proven by Lean 4 kernel!):
  Inside the Art. 977-2 décote zone (1.3M € .. 1.4M €), each +10,000 € of real estate
  adds **195 € (`1.95%` marginal rate = 0.70% bracket + 1.25% décote clawback)** —
  which STRICTLY EXCEEDS the **1.50% top billionaire bracket** above 10,000,000 €
  (150 € per +10,000 €)!
-/
theorem ifi_decote_marginal_195bps_exceeds_top_bracket_150bps :
    (ifiNetTenThousandths 1320000 - ifiNetTenThousandths 1310000) = 1950000 ∧
    (ifiNetTenThousandths 12010000 - ifiNetTenThousandths 12000000) = 1500000 ∧
    (ifiNetTenThousandths 1320000 - ifiNetTenThousandths 1310000) >
      (ifiNetTenThousandths 12010000 - ifiNetTenThousandths 12000000) := by
  decide

/--
  Theorem 4: At P = 1,400,000 €, the décote reaches exactly 0 (continuous exit from décote band).
-/
theorem ifi_decote_continuous_exit_at_1_4M :
    ifiNetTenThousandths 1400000 - ifiNetTenThousandths 1399999 = 195 := by
  decide

end ImpotsLean.Rules.IFI
