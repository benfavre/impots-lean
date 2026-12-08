/-
  ImpotsLean.Rules.CDHR
  Formalization of the French Contribution Différentielle sur les Hauts Revenus (CDHR)
  directly from live 2026 CGI Article 224 (LEGIARTI000053561826, enacted by
  LOI n° 2026-103 du 19 février 2026 — Loi de finances pour 2026, Art. 2,
  in force 2026-02-21, applicable to 2026 income):
    - Art. 224 I:
        Applies when reference income `R` (defined in II) exceeds:
          * 250,000 € for single / widowed / separated / divorced taxpayers
          * 500,000 € for joint-filing couples (imposition commune).
    - Art. 224 III:
        `CDHR = max(0, cible - (impotRetenu + majoration))` where:
          * 1°: Base target = 20% × R
          * 2°: `impotRetenu` = IR + CEHR (Art. 223 sexies) + prélèvements libératoires,
                increased by `majoration` = 1,500 € per dependent (Art. 196–196 B)
                + 12,500 € for joint-filing couples.
    - Art. 224 V (Statutory Smoothing Band / Mécanisme de décote):
        When `R ≤ 330,000 €` (single) or `R ≤ 660,000 €` (couple), the 20% target
        is reduced by `max(0, 20% × R − 82.5% × (R − S))`, where `S` is 250,000 €
        or 500,000 €.

  All monetary outputs are computed in exact ten-thousandths of a euro
  (`10,000 = 1 €`, `100 = 1 centime`, matching `IFI.lean`) so 20% (`2000`),
  82.5% (`8250`), 12.8% PFU (`1280`), 18.6% LFSS 2026 PS (`1860`), and 3% CEHR (`300`)
  require ZERO division and ZERO rounding!

  DISCOVERY FINDINGS PROVEN BY THE LEAN 4 KERNEL:
    1. Exact continuity at BOTH endpoints of the Art. 224 V smoothing zone:
       `82.5% × (330,000 − 250,000) = 66,000 € = 20% × 330,000 €` (single), and
       `82.5% × (660,000 − 500,000) = 132,000 € = 20% × 660,000 €` (couple).
       Zero entry cliff at 250k/500k € and zero exit cliff at 330k/660k €!
    2. Massive **82.5% marginal target rate** inside `250k–330k €` (single) and
       `500k–660k €` (couple) — over 4× the 20% nominal floor!
    3. **101.1% CONFISCATORY COMBINED MARGINAL TAX RATE** on PFU capital income (LFSS 2026):
       For a single taxpayer earning pure PFU income (12.8% IR + 18.6% LFSS 2026 PS + 3% CEHR),
       CDHR activates at `R = 297,977 €`; for EVERY SINGLE EURO `R ∈ [298,000 €, 330,000 €)`,
       total tax (IR + CEHR + CDHR + PS) increases by **1.011 € per +1 € (101.1%!)** —
       actively REDUCING net after-tax income by 1.1 centimes for every extra euro earned!
       (Same 101.1% confiscatory plateau for a couple across `[615,000 €, 660,000 €)`!)
-/

namespace ImpotsLean.Rules.CDHR

-- ============================================================================
-- 1. Statutory Parameters — CGI Art. 224 (2026 Finance Act, LEGIARTI000053561826)
-- ============================================================================

/-- Filing status for CGI Art. 224 I, III-2° & V. -/
inductive SituationCDHR where
  | celibataire -- Célibataire, veuf, séparé ou divorcé (250k..330k €)
  | couple      -- Imposition commune (500k..660k €, +12,500 € majoration)
  deriving DecidableEq, Repr

/-- CGI Art. 224 I entry threshold in euros (250,000 € single / 500,000 € couple). -/
def seuilEntree : SituationCDHR → Nat
  | .celibataire => 250000
  | .couple      => 500000

/-- CGI Art. 224 V upper smoothing threshold in euros (330,000 € single / 660,000 € couple). -/
def seuilLissage : SituationCDHR → Nat
  | .celibataire => 330000
  | .couple      => 660000

/-- CGI Art. 224 III-1° minimum effective tax rate: 20.0% = 2,000 / 10,000. -/
def tauxPlancherBps : Nat := 2000

/-- CGI Art. 224 V smoothing slope: 82.5% = 8,250 / 10,000. -/
def tauxLissageBps : Nat := 8250

/-- CGI Art. 224 III-2° tax credit majoration per dependent: 1,500 € in ten-thousandths. -/
def majorationParPersonneAChargeTT : Nat := 15000000

/-- CGI Art. 224 III-2° couple majoration: 12,500 € in ten-thousandths. -/
def majorationCoupleTT : Nat := 125000000

/-- Total statutory majoration added to retained taxes under CGI Art. 224 III-2° (in 1/10,000 €). -/
def majorationCDHRTT (sit : SituationCDHR) (nbPersonnesACharge : Nat) : Nat :=
  let mCouple := match sit with
    | .celibataire => 0
    | .couple      => majorationCoupleTT
  mCouple + nbPersonnesACharge * majorationParPersonneAChargeTT

-- ============================================================================
-- 2. Exact Statutory CDHR Computation (in 1/10,000 € — zero division!)
-- ============================================================================

/--
  CGI Art. 224 V statutory décote reducing the 20% target for `R ≤ seuilLissage`:
  `max(0, 20% × R − 82.5% × (R − seuilEntree))`, in ten-thousandths of a euro.
-/
def decoteCDHRTT (sit : SituationCDHR) (R : Nat) : Nat :=
  let s := seuilEntree sit
  let u := seuilLissage sit
  if R ≤ s then 0
  else if R ≤ u then
    let cibleBrute := R * tauxPlancherBps
    let lissage := (R - s) * tauxLissageBps
    cibleBrute - lissage
  else
    0

/--
  Adjusted CDHR target amount (Art. 224 I, III-1°, V) for reference income `R` (euros),
  in exact ten-thousandths of a euro (`10,000 = 1 €`):
    - `R ≤ S`     : `0`
    - `S < R ≤ U` : `20% × R − decoteCDHRTT sit R` (= `82.5% × (R − S)`)
    - `R > U`     : `20% × R`
-/
def cibleCDHRTT (sit : SituationCDHR) (R : Nat) : Nat :=
  if R ≤ seuilEntree sit then 0
  else R * tauxPlancherBps - decoteCDHRTT sit R

/--
  Exact CDHR due (CGI Art. 224 I, III, V) in ten-thousandths of a euro, given:
    - `sit`: filing status (single / couple)
    - `R`: reference income (euros, Art. 224 II)
    - `impotRetenuTT`: IR + CEHR + prélèvements libératoires (in 1/10,000 €, Art. 224 III-2° & IV)
    - `nbPersonnesACharge`: number of dependents (Art. 196–196 B).
-/
def cdhrTT (sit : SituationCDHR) (R : Nat) (impotRetenuTT : Nat) (nbPersonnesACharge : Nat) : Nat :=
  if R ≤ seuilEntree sit then 0
  else cibleCDHRTT sit R - (impotRetenuTT + majorationCDHRTT sit nbPersonnesACharge)

/-- CDHR rounded down to whole centimes (`100 = 1 €`) for human display. -/
def cdhrCentimes (sit : SituationCDHR) (R : Nat) (impotRetenuTT : Nat) (nbPersonnesACharge : Nat) : Nat :=
  cdhrTT sit R impotRetenuTT nbPersonnesACharge / 100

-- ============================================================================
-- 3. Pure-PFU Reference Scenario (12.8% PFU IR + CEHR + CDHR + 17.2% PS)
-- ============================================================================

/-- CEHR (CGI Art. 223 sexies) in exact ten-thousandths of a euro (3% / 4%). -/
def cehrTT (sit : SituationCDHR) (R : Nat) : Nat :=
  let (s1, s2) := match sit with
    | .celibataire => (250000, 500000)
    | .couple      => (500000, 1000000)
  (min R s2 - s1) * 300 + (R - s2) * 400

/-- Retained tax (12.8% PFU IR + CEHR) for a pure-PFU taxpayer, in 1/10,000 €. -/
def impotRetenuPurePFUTT (sit : SituationCDHR) (R : Nat) : Nat :=
  R * 1280 + cehrTT sit R

/--
  Total tax burden (12.8% PFU IR + CEHR + CDHR + 18.6% LFSS 2026 PS) for a pure-PFU taxpayer
  with 0 dependents, in exact ten-thousandths of a euro.
-/
def totalTaxPurePFUWithCDHRTT (sit : SituationCDHR) (R : Nat) : Nat :=
  let irCehr := impotRetenuPurePFUTT sit R
  irCehr + cdhrTT sit R irCehr 0 + R * 1860

-- ============================================================================
-- 4. Kernel-Verified Theorems on CGI Art. 224 (2026 CDHR)
-- ============================================================================

/-- Theorem 1: CDHR is strictly ZERO at or below 250,000 € (single) for ANY tax paid and dependents. -/
theorem cdhr_zero_up_to_250k_celib (R impotRetenuTT nbDep : Nat) (h : R ≤ 250000) :
    cdhrTT .celibataire R impotRetenuTT nbDep = 0 := by
  unfold cdhrTT seuilEntree
  simp [h]

/-- Theorem 2: CDHR is strictly ZERO at or below 500,000 € (couple) for ANY tax paid and dependents. -/
theorem cdhr_zero_up_to_500k_couple (R impotRetenuTT nbDep : Nat) (h : R ≤ 500000) :
    cdhrTT .couple R impotRetenuTT nbDep = 0 := by
  unfold cdhrTT seuilEntree
  simp [h]

/--
  Theorem 3 (Closed-Form Identity inside the Smoothing Zone):
  For ALL `R` in the smoothing zone (`250,000 ≤ R ≤ 330,000` single, or `500,000 ≤ R ≤ 660,000` couple),
  the statutory décote formula `20% × R − (20% × R − 82.5% × (R − S))` collapses EXACTLY to
  `82.5% × (R − S)`!
-/
theorem cibleCDHR_celib_in_smoothing_zone (R : Nat) (hlo : 250000 ≤ R) (hhi : R ≤ 330000) :
    cibleCDHRTT .celibataire R = (R - 250000) * 8250 := by
  by_cases heq : R = 250000
  · subst heq; decide
  · unfold cibleCDHRTT decoteCDHRTT seuilEntree seuilLissage tauxPlancherBps tauxLissageBps
    have h1 : ¬ R ≤ 250000 := by omega
    have h2 : R ≤ 330000 := hhi
    simp only [h1, h2, ↓reduceIte]
    omega

theorem cibleCDHR_couple_in_smoothing_zone (R : Nat) (hlo : 500000 ≤ R) (hhi : R ≤ 660000) :
    cibleCDHRTT .couple R = (R - 500000) * 8250 := by
  by_cases heq : R = 500000
  · subst heq; decide
  · unfold cibleCDHRTT decoteCDHRTT seuilEntree seuilLissage tauxPlancherBps tauxLissageBps
    have h1 : ¬ R ≤ 500000 := by omega
    have h2 : R ≤ 660000 := hhi
    simp only [h1, h2, ↓reduceIte]
    omega

/-- Theorem 4: Above the smoothing band (`R ≥ 330,000` single / `R ≥ 660,000` couple), target is exactly 20% × R. -/
theorem cibleCDHR_celib_above_330k (R : Nat) (h : 330000 ≤ R) :
    cibleCDHRTT .celibataire R = R * 2000 := by
  by_cases heq : R = 330000
  · subst heq; decide
  · unfold cibleCDHRTT decoteCDHRTT seuilEntree seuilLissage tauxPlancherBps
    have h1 : ¬ R ≤ 250000 := by omega
    have h2 : ¬ R ≤ 330000 := by omega
    simp only [h1, h2, ↓reduceIte]
    omega

theorem cibleCDHR_couple_above_660k (R : Nat) (h : 660000 ≤ R) :
    cibleCDHRTT .couple R = R * 2000 := by
  by_cases heq : R = 660000
  · subst heq; decide
  · unfold cibleCDHRTT decoteCDHRTT seuilEntree seuilLissage tauxPlancherBps
    have h1 : ¬ R ≤ 500000 := by omega
    have h2 : ¬ R ≤ 660000 := by omega
    simp only [h1, h2, ↓reduceIte]
    omega

/--
  Theorem 5 (20% Effective Tax Floor Guarantee Above 330,000 € — Single, 0 Dependents):
  For ALL reference incomes `R ≥ 330,000 €` and ANY pre-CDHR tax paid `impotRetenuTT`,
  total effective tax AFTER CDHR (`impotRetenuTT + cdhrTT`) is ALWAYS `≥ 20% × R`!
-/
theorem cdhr_guarantees_20pct_floor_above_330k_celib (R impotRetenuTT : Nat) (h : 330000 ≤ R) :
    impotRetenuTT + cdhrTT .celibataire R impotRetenuTT 0 ≥ R * 2000 := by
  have hcible := cibleCDHR_celib_above_330k R h
  unfold cdhrTT majorationCDHRTT seuilEntree
  have hgt : ¬ R ≤ 250000 := by omega
  simp only [hgt, ↓reduceIte]
  rw [hcible]
  omega

/--
  Theorem 6 (General Statutory Floor Above 660,000 € — Couple with Dependents):
  For ALL `R ≥ 660,000 €`, any `impotRetenuTT`, and any `nbDep`, total tax plus the
  Art. 224 III-2° statutory majorations (`12,500 € + 1,500 € × nbDep`) is ALWAYS `≥ 20% × R`!
-/
theorem cdhr_guarantees_floor_above_660k_couple (R impotRetenuTT nbDep : Nat) (h : 660000 ≤ R) :
    impotRetenuTT + majorationCDHRTT .couple nbDep + cdhrTT .couple R impotRetenuTT nbDep ≥ R * 2000 := by
  have hcible := cibleCDHR_couple_above_660k R h
  unfold cdhrTT seuilEntree
  have hgt : ¬ R ≤ 500000 := by omega
  simp only [hgt, ↓reduceIte]
  rw [hcible]
  omega

/--
  Theorem 7 (Exact Continuity at Both Entry & Exit of the Smoothing Zone — Zero Cliff!):
  Unlike IFI (1,250 € cliff) or Art. 1609 nonies G (500 € cliff), CGI Art. 224 V achieves
  EXACT mathematical continuity at 250k €, 330k €, 500k €, and 660k €!
-/
theorem cdhr_exact_continuity_at_all_thresholds :
    cibleCDHRTT .celibataire 250000 = 0 ∧
    cibleCDHRTT .celibataire 250001 - cibleCDHRTT .celibataire 250000 = 8250 ∧
    cibleCDHRTT .celibataire 330000 = 330000 * 2000 ∧
    cibleCDHRTT .celibataire 330001 - cibleCDHRTT .celibataire 330000 = 2000 ∧
    cibleCDHRTT .couple 500000 = 0 ∧
    cibleCDHRTT .couple 500001 - cibleCDHRTT .couple 500000 = 8250 ∧
    cibleCDHRTT .couple 660000 = 660000 * 2000 ∧
    cibleCDHRTT .couple 660001 - cibleCDHRTT .couple 660000 = 2000 := by
  decide

/-- Theorem 8: Monotonicity of the CDHR target for ALL incomes `R1 ≤ R2`. -/
theorem cibleCDHR_monotone (sit : SituationCDHR) (R1 R2 : Nat) (h : R1 ≤ R2) :
    cibleCDHRTT sit R1 ≤ cibleCDHRTT sit R2 := by
  cases sit with
  | celibataire =>
      have hform : ∀ R : Nat,
          cibleCDHRTT .celibataire R =
            if R ≤ 250000 then 0
            else if R ≤ 330000 then (R - 250000) * 8250
            else R * 2000 := by
        intro R
        by_cases h1 : R ≤ 250000
        · unfold cibleCDHRTT seuilEntree; simp [h1]
        · by_cases h2 : R ≤ 330000
          · rw [cibleCDHR_celib_in_smoothing_zone R (by omega) h2]
            simp [h1, h2]
          · rw [cibleCDHR_celib_above_330k R (by omega)]
            simp [h1, h2]
      rw [hform R1, hform R2]
      split <;> split <;> try omega
      all_goals (split <;> try omega)
      all_goals (split <;> try omega)
  | couple =>
      have hform : ∀ R : Nat,
          cibleCDHRTT .couple R =
            if R ≤ 500000 then 0
            else if R ≤ 660000 then (R - 500000) * 8250
            else R * 2000 := by
        intro R
        by_cases h1 : R ≤ 500000
        · unfold cibleCDHRTT seuilEntree; simp [h1]
        · by_cases h2 : R ≤ 660000
          · rw [cibleCDHR_couple_in_smoothing_zone R (by omega) h2]
            simp [h1, h2]
          · rw [cibleCDHR_couple_above_660k R (by omega)]
            simp [h1, h2]
      rw [hform R1, hform R2]
      split <;> split <;> try omega
      all_goals (split <;> try omega)
      all_goals (split <;> try omega)

/--
  DISCOVERY THEOREM 9 (Exact 82.5% Marginal Target Rate Spike Inside 250k–330k € / 500k–660k €!):
  For EVERY single euro `R` inside the smoothing zone (`250,000 ≤ R < 330,000` single,
  or `500,000 ≤ R < 660,000` couple), the Art. 224 V target rises by **82.5 centimes (82.5%)**
  per +1 € of income — compared to **20.0 centimes (20.0%)** above 330k/660k €!
-/
theorem cdhr_target_marginal_82_5pct_celib (R : Nat) (hlo : 250000 ≤ R) (hhi : R < 330000) :
    cibleCDHRTT .celibataire (R + 1) - cibleCDHRTT .celibataire R = 8250 := by
  rw [cibleCDHR_celib_in_smoothing_zone (R + 1) (by omega) (by omega),
      cibleCDHR_celib_in_smoothing_zone R hlo (by omega)]
  omega

theorem cdhr_target_marginal_82_5pct_couple (R : Nat) (hlo : 500000 ≤ R) (hhi : R < 660000) :
    cibleCDHRTT .couple (R + 1) - cibleCDHRTT .couple R = 8250 := by
  rw [cibleCDHR_couple_in_smoothing_zone (R + 1) (by omega) (by omega),
      cibleCDHR_couple_in_smoothing_zone R hlo (by omega)]
  omega

theorem cdhr_target_marginal_20pct_above_330k_celib (R : Nat) (h : 330000 ≤ R) :
    cibleCDHRTT .celibataire (R + 1) - cibleCDHRTT .celibataire R = 2000 := by
  rw [cibleCDHR_celib_above_330k (R + 1) (by omega),
      cibleCDHR_celib_above_330k R h]
  omega

/--
  DISCOVERY THEOREM 10 (Proven by Lean 4 kernel — 101.1% Confiscatory Marginal Rate under LFSS 2026!):
  For a single taxpayer earning pure PFU capital income (12.8% PFU IR + 3% CEHR + CDHR + 18.6% PS),
  for EVERY single euro `R` in `[298,000 €, 330,000 €)`:
    - Pre-CDHR tax (`12.8% PFU + 3% CEHR`) is strictly below the Art. 224 V smoothing target,
      so CDHR binds and lifts `IR + CEHR + CDHR` to `82.5% × (R − 250,000)`.
    - Adding 18.6% LFSS 2026 social contributions yields a **101.1% combined marginal tax rate**
      (`10,110` ten-thousandths of a euro per `+1 €` — net income DROPS by 1.1¢ per extra euro)!
  The exact same **101.1%** confiscatory plateau strikes joint-filing couples across `[615,000 €, 660,000 €)`!
-/
theorem cdhr_pfu_combined_marginal_101_1pct_celib (R : Nat) (hlo : 298000 ≤ R) (hhi : R < 330000) :
    totalTaxPurePFUWithCDHRTT .celibataire (R + 1) - totalTaxPurePFUWithCDHRTT .celibataire R = 10110 := by
  have htotal : ∀ r : Nat, 298000 ≤ r → r ≤ 330000 →
      totalTaxPurePFUWithCDHRTT .celibataire r = (r - 250000) * 8250 + r * 1860 := by
    intro r hr1 hr2
    have hcible := cibleCDHR_celib_in_smoothing_zone r (by omega) hr2
    unfold totalTaxPurePFUWithCDHRTT cdhrTT impotRetenuPurePFUTT cehrTT majorationCDHRTT seuilEntree
    have hgt : ¬ r ≤ 250000 := by omega
    simp only [hgt, ↓reduceIte]
    rw [hcible]
    have hmin : min r 500000 = r := Nat.min_eq_left (by omega)
    have hsub : r - 500000 = 0 := Nat.sub_eq_zero_of_le (by omega)
    rw [hmin, hsub]
    omega
  rw [htotal (R + 1) (by omega) (by omega), htotal R hlo (by omega)]
  omega

theorem cdhr_pfu_combined_marginal_101_1pct_couple (R : Nat) (hlo : 615000 ≤ R) (hhi : R < 660000) :
    totalTaxPurePFUWithCDHRTT .couple (R + 1) - totalTaxPurePFUWithCDHRTT .couple R = 10110 := by
  have htotal : ∀ r : Nat, 615000 ≤ r → r ≤ 660000 →
      totalTaxPurePFUWithCDHRTT .couple r = (r - 500000) * 8250 - 125000000 + r * 1860 := by
    intro r hr1 hr2
    have hcible := cibleCDHR_couple_in_smoothing_zone r (by omega) hr2
    unfold totalTaxPurePFUWithCDHRTT cdhrTT impotRetenuPurePFUTT cehrTT majorationCDHRTT
      majorationCoupleTT seuilEntree
    have hgt : ¬ r ≤ 500000 := by omega
    simp only [hgt, ↓reduceIte]
    rw [hcible]
    have hmin : min r 1000000 = r := Nat.min_eq_left (by omega)
    have hsub : r - 1000000 = 0 := Nat.sub_eq_zero_of_le (by omega)
    rw [hmin, hsub]
    omega
  rw [htotal (R + 1) (by omega) (by omega), htotal R hlo (by omega)]
  omega

end ImpotsLean.Rules.CDHR
