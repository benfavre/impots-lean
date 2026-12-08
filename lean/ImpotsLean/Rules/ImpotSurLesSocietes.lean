/-
  ImpotsLean.Rules.ImpotSurLesSocietes
  Formalization of French Corporate Income Tax (Impôt sur les sociétés — IS)
  directly from CGI Article 219 (LEGIARTI000053542939, in force 2026-02-21)
  and Contribution sociale sur l'IS (CGI Art. 235 ter ZC).

  Proves monotonicity of standard and PME schedules, bounds the PME tax advantage
  at 4,250 €, AND proves the real 10,000,000 € turnover cliff ("effet de seuil PME"):
  +1 € of turnover causes an instant +4,250 € corporate tax jump (425,000% marginal rate!).
-/

namespace ImpotsLean.Rules.IS

/-- Statutory parameters from CGI Art. 219 I & I-b (2026). -/
def tauxNormalPct : Nat := 25       -- 25% standard rate
def tauxPmePct : Nat := 15          -- 15% PME reduced rate
def plafondBeneficePme : Nat := 42500      -- 42,500 € profit cap
def plafondCaPme : Nat := 10000000         -- 10,000,000 € turnover cap

/-- PME eligibility under CGI Art. 219 I-b (simplified to turnover + ownership flags). -/
def isEligiblePme (caEuros : Nat) (capitalLibere75PctPersonnesPhysiques : Bool) : Bool :=
  decide (caEuros ≤ plafondCaPme) && capitalLibere75PctPersonnesPhysiques

/-- Corporate tax (IS) in exact centimes (1/100 €) for profit `benefice` (euros). -/
def isCentimes (benefice : Nat) (caEuros : Nat) (qualifiesOwnership : Bool) : Nat :=
  if isEligiblePme caEuros qualifiesOwnership then
    let tranchePme := min benefice plafondBeneficePme
    let trancheNormale := benefice - plafondBeneficePme
    tranchePme * tauxPmePct + trancheNormale * tauxNormalPct
  else
    benefice * tauxNormalPct

/-- Standard (non-PME) corporate tax in centimes. -/
def isStandardCentimes (benefice : Nat) : Nat :=
  benefice * tauxNormalPct

/-- Contribution sociale sur l'IS (CGI Art. 235 ter ZC): 3.3% on IS exceeding 763,000 € (when CA >= 7.63M €).
    Since 3.3% of 1 € = 3.3 centimes, `(excess * 33) / 10` yields exact centimes. -/
def contributionSocialeISCentimes (isEuros : Nat) (caEuros : Nat) : Nat :=
  if caEuros < 7630000 || isEuros ≤ 763000 then 0
  else ((isEuros - 763000) * 33) / 10

-- ============================================================================
-- Kernel-Verified Theorems on CGI Art. 219
-- ============================================================================

/-- Theorem 1: Standard 25% IS is monotonically non-decreasing in profit. -/
theorem is_standard_monotone (b1 b2 : Nat) (h : b1 ≤ b2) :
    isStandardCentimes b1 ≤ isStandardCentimes b2 := by
  unfold isStandardCentimes tauxNormalPct
  exact Nat.mul_le_mul_right 25 h

/-- Theorem 2: PME IS is monotonically non-decreasing in profit (for fixed qualifying turnover). -/
theorem is_pme_monotone_in_profit (b1 b2 ca : Nat) (h : b1 ≤ b2) :
    isCentimes b1 ca true ≤ isCentimes b2 ca true := by
  unfold isCentimes
  by_cases hp : isEligiblePme ca true = true
  · simp only [hp, ↓reduceIte]
    have h1 : min b1 plafondBeneficePme * tauxPmePct ≤ min b2 plafondBeneficePme * tauxPmePct :=
      Nat.mul_le_mul_right _ (by omega)
    have h2 : (b1 - plafondBeneficePme) * tauxNormalPct ≤ (b2 - plafondBeneficePme) * tauxNormalPct :=
      Nat.mul_le_mul_right _ (by omega)
    exact Nat.add_le_add h1 h2
  · simp only [hp, Bool.false_eq_true, ↓reduceIte]
    exact Nat.mul_le_mul_right _ h

/-- Theorem 3: The Art. 219 I-b PME reduced rate saves at most 4,250 € (425,000 centimes) for ANY profit. -/
theorem is_pme_max_saving_4250_euros (b ca : Nat) :
    isStandardCentimes b - isCentimes b ca true ≤ 425000 := by
  unfold isStandardCentimes isCentimes tauxNormalPct tauxPmePct plafondBeneficePme
  by_cases hp : isEligiblePme ca true = true
  · simp only [hp, ↓reduceIte]
    by_cases hb : b ≤ 42500
    · have hm : min b 42500 = b := Nat.min_eq_left hb
      have hs : b - 42500 = 0 := Nat.sub_eq_zero_of_le hb
      rw [hm, hs]
      omega
    · have hm : min b 42500 = 42500 := Nat.min_eq_right (by omega)
      rw [hm]
      omega
  · simp only [hp, Bool.false_eq_true, ↓reduceIte]
    omega

/--
  DISCOVERY THEOREM 4 (Proven by Lean 4 kernel!):
  CGI Art. 219 I-b creates a massive **+4,250 € turnover cliff ("effet de seuil")**
  at CA = 10,000,000 €:
  A PME with 50,000 € profit earning +1 € of turnover (10,000,000 € -> 10,000,001 €)
  jumps from 8,250 € to 12,500 € of IS — an effective marginal tax rate of **425,000%** on that 1 €!
-/
theorem is_pme_10M_turnover_cliff_4250_euros :
    isCentimes 50000 10000001 true - isCentimes 50000 10000000 true = 425000 := by
  decide

end ImpotsLean.Rules.IS
