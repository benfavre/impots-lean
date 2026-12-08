/-
  ImpotsLean.Rules.BSPCEAGA
  Formalization of French Startup Equity Taxation (BSPCE & Actions Gratuites AGA)
  directly from live 2026 CGI Art. 163 bis G (LEGIARTI000053543883), Art. 80 quaterdecies
  (LEGIARTI000042340496), and LFSS 2026 social contributions (18.6% PS):
    - BSPCE (CGI Art. 163 bis G I-1):
        * Seniority ≥ 3 years in company: 12.8% flat IR + 18.6% PS = **31.4%**
        * Seniority < 3 years in company: 30.0% flat IR + 18.6% PS = **48.6%** (+17.2 pt cliff!)
    - Actions Gratuites / AGA (CGI Art. 80 quaterdecies — acquisition gain):
        * Fraction ≤ 300,000 €: 50% IR abatement + 18.6% PS
          (effective rate = `0.5 × TMI% + 18.6%`, omitting CSG deductibility for conservative bound)
        * Fraction > 300,000 €: NO 50% abatement (`1.0 × TMI%`) + 10% CSS L137-14 employee
          contribution + 9.7% salary CSG/CRDS = `TMI% + 19.7%`!
-/

namespace ImpotsLean.Rules.BSPCEAGA

/-- Statutory AGA acquisition-gain threshold (300,000 € — CGI Art. 80 quaterdecies I). -/
def seuilAGAEuros : Nat := 300000

/-- BSPCE tax (centimes) on exercise gain `gainEuros` given `ancienneteAns` (years in company).
    LFSS 2026: 31.4% if ≥ 3 years, 48.6% if < 3 years. -/
def taxeBSPCECentimes (gainEuros ancienneteAns : Nat) : Nat :=
  let tauxPermille := if ancienneteAns ≥ 3 then 314 else 486
  (gainEuros * tauxPermille) / 10

/-- AGA acquisition-gain tax (centimes) on `gainEuros` at marginal IR bracket `tmiPct` (%).
    Under 300k €: 50% abatement (`tmi/2 + 18.6%` PS).
    Above 300k €: full `tmi + 19.7%` (9.7% salary CSG/CRDS + 10% CSS L137-14 contribution). -/
def taxeAGACentimes (gainEuros tmiPct : Nat) : Nat :=
  let partBas := min gainEuros seuilAGAEuros
  let partHaut := gainEuros - seuilAGAEuros
  let taxBas := (partBas * (tmiPct * 5 + 186)) / 10
  let taxHaut := (partHaut * (tmiPct * 10 + 197)) / 10
  taxBas + taxHaut

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

/-- KERNEL PROOF OF THE 3-YEAR BSPCE SENIORITY CLIFF (+17.2 percentage points = +17,200 € on 100k €!): -/
theorem bspce_3yr_seniority_cliff_17_2pct_on_100k :
    taxeBSPCECentimes 100000 2 - taxeBSPCECentimes 100000 3 = 1720000 := by decide

theorem bspce_seniority_strictly_cheaper (g : Nat) (hg : g ≥ 1) :
    taxeBSPCECentimes g 3 < taxeBSPCECentimes g 2 := by
  unfold taxeBSPCECentimes
  simp only [show 3 ≥ 3 by omega, show ¬(2 ≥ 3) by omega, ↓reduceIte]
  omega

/-- KERNEL PROOF OF THE 300,000 € AGA MARGINAL JUMP (at TMI 45%: 41.1% below → 64.7% above = +23.6 pts!): -/
theorem aga_300k_marginal_jump_at_tmi45 :
    (taxeAGACentimes 301000 45 - taxeAGACentimes 300000 45) -
    (taxeAGACentimes 300000 45 - taxeAGACentimes 299000 45) = 23600 := by decide

theorem aga_monotone (g1 g2 tmi : Nat) (h : g1 ≤ g2) :
    taxeAGACentimes g1 tmi ≤ taxeAGACentimes g2 tmi := by
  unfold taxeAGACentimes seuilAGAEuros
  dsimp only
  have h1 : min g1 300000 ≤ min g2 300000 := by omega
  have h2 : g1 - 300000 ≤ g2 - 300000 := by omega
  have hm1 : min g1 300000 * (tmi * 5 + 186) ≤ min g2 300000 * (tmi * 5 + 186) :=
    Nat.mul_le_mul_right _ h1
  have hm2 : (g1 - 300000) * (tmi * 10 + 197) ≤ (g2 - 300000) * (tmi * 10 + 197) :=
    Nat.mul_le_mul_right _ h2
  have hd1 : min g1 300000 * (tmi * 5 + 186) / 10 ≤ min g2 300000 * (tmi * 5 + 186) / 10 :=
    Nat.div_le_div_right hm1
  have hd2 : (g1 - 300000) * (tmi * 10 + 197) / 10 ≤ (g2 - 300000) * (tmi * 10 + 197) / 10 :=
    Nat.div_le_div_right hm2
  omega

end ImpotsLean.Rules.BSPCEAGA
