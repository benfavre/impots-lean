/-
  ImpotsLean.Rules.TaxeSalaires
  Formalization of French Payroll Tax on VAT-Exempt Employers (Taxe sur les Salaires)
  directly from live 2026 CGI statutory text:
    - CGI Art. 231 1, 2 bis & 5 (LEGIARTI000054370158, 2026 live brackets):
        * Base rate: 4.25% up to 9,229 € individual annual remuneration
        * 2nd bracket: 8.50% from 9,229 € to 18,423 €
        * Top bracket: 13.60% above 18,423 €
        * DOM flat rates (Art. 231-5): 2.95% (Guadeloupe, Martinique, Réunion), 2.55% (Guyane, Mayotte)
    - CGI Art. 1679 (LEGIARTI000026950015 — Franchise & Décote):
        * Franchise: 0 € when gross annual tax ≤ 1,200 €
        * Décote: when 1,200 € < T ≤ 2,040 €, net tax = T − 3/4 × (2,040 − T) = 1.75 × T − 1,530 €
    - CGI Art. 1679 A (LEGIARTI000054373070, 2026 live!):
        * Associations (Loi 1901), foundations, unions: 24,256 € annual tax abatement!

  NEW STATUTORY CLIFF DISCOVERY PROVEN BY LEAN 4 KERNEL:
    Under CGI Art. 1679, crossing 1,200 € → 1,201 € of gross Taxe sur les Salaires triggers
    an instant **+571.75 € cliff** (because the décote formula `T - 3/4*(2040 - T)` evaluates
    to 570 € at T = 1,200 €, NOT 0 €!), followed by a **1.75× marginal multiplier** up to 2,040 €!
-/

namespace ImpotsLean.Rules.TaxeSalaires

inductive ZoneTaxeSalaires where
  | metropole      -- 4.25% / 8.50% / 13.60% (Art. 231 1 & 2 bis)
  | dom295         -- 2.95% flat (Guadeloupe, Martinique, Réunion — Art. 231-5)
  | guyaneMayotte  -- 2.55% flat (Guyane, Mayotte — Art. 231-5)
  deriving DecidableEq, Repr

/-- CGI Art. 231-2 bis 2026 brackets (euros). -/
def seuil1_2026 : Nat := 9229
def seuil2_2026 : Nat := 18423

/-- CGI Art. 1679 A 2026 association abatement (euros). -/
def abattementAssociation2026 : Nat := 24256

/-- Gross Taxe sur les Salaires for one employee earning `remEuros` (euros),
    returned in exact ten-thousandths of a euro (`10,000 = 1 €`, zero division!). -/
def taxeSalairesBruteIndivTT (zone : ZoneTaxeSalaires) (remEuros : Nat) : Nat :=
  match zone with
  | .metropole =>
      let t1 := min remEuros seuil1_2026 * 425
      let t2 := (min remEuros seuil2_2026 - seuil1_2026) * 850
      let t3 := (remEuros - seuil2_2026) * 1360
      t1 + t2 + t3
  | .dom295 => remEuros * 295
  | .guyaneMayotte => remEuros * 255

/-- CGI Art. 1679 franchise & décote applied to gross annual tax `taxBruteEuros` (euros),
    returned in exact centimes (`100 = 1 €`):
      - `T ≤ 1,200`       : `0`
      - `1,200 < T ≤ 2,040`: `T - 3/4 × (2,040 - T)` = `(7 * T - 6120) * 25` centimes!
      - `T > 2,040`       : `T * 100` centimes. -/
def taxeApresFranchiseDecoteCentimes (taxBruteEuros : Nat) : Nat :=
  if taxBruteEuros ≤ 1200 then
    0
  else if taxBruteEuros ≤ 2040 then
    -- T * 100 - (2040 - T) * 75 = (175 * T - 153000) centimes
    175 * taxBruteEuros - 153000
  else
    taxBruteEuros * 100

/-- Net Taxe sur les Salaires (centimes) after optional Art. 1679 A association abatement (24,256 €). -/
def taxeSalairesNetteCentimes (taxBruteEuros : Nat) (estAssociation : Bool) : Nat :=
  let afterAbat := if estAssociation then taxBruteEuros - abattementAssociation2026 else taxBruteEuros
  taxeApresFranchiseDecoteCentimes afterAbat

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

/-- KERNEL PROOF OF THE CGI ART. 1679 ENTRY CLIFF:
    At gross tax = 1,200 €, net tax is 0 €. At 1,201 € (+1 €), net tax jumps to **571.75 €**
    (+571.75 € cliff on +1 € of gross tax!). -/
theorem taxe_salaires_1200_entry_cliff_571_75_eur :
    taxeApresFranchiseDecoteCentimes 1200 = 0 ∧
    taxeApresFranchiseDecoteCentimes 1201 = 57175 := by decide

/-- Exact continuity at the upper décote exit (2,040 € -> 2,041 € = +1.00 €). -/
theorem taxe_salaires_2040_exit_continuous :
    taxeApresFranchiseDecoteCentimes 2040 = 204000 ∧
    taxeApresFranchiseDecoteCentimes 2041 = 204100 := by decide

/-- Inside the décote band (1,201..2,039 €), every +1 € of gross tax adds 1.75 € of net tax! -/
theorem taxe_salaires_decote_multiplier_175pct (t : Nat) (hlo : 1201 ≤ t) (hhi : t < 2040) :
    taxeApresFranchiseDecoteCentimes (t + 1) - taxeApresFranchiseDecoteCentimes t = 175 := by
  unfold taxeApresFranchiseDecoteCentimes
  simp only [show ¬(t + 1 ≤ 1200) by omega, show t + 1 ≤ 2040 by omega,
             show ¬(t ≤ 1200) by omega, show t ≤ 2040 by omega, ↓reduceIte]
  omega

theorem taxe_salaires_association_exempt_up_to_25456 :
    taxeSalairesNetteCentimes 25456 true = 0 ∧
    taxeSalairesNetteCentimes 25457 true = 57175 := by decide

theorem taxe_salaires_monotone_indiv (zone : ZoneTaxeSalaires) (r1 r2 : Nat) (h : r1 ≤ r2) :
    taxeSalairesBruteIndivTT zone r1 ≤ taxeSalairesBruteIndivTT zone r2 := by
  unfold taxeSalairesBruteIndivTT seuil1_2026 seuil2_2026
  cases zone
  · dsimp only
    have h1 : min r1 9229 * 425 ≤ min r2 9229 * 425 := Nat.mul_le_mul_right _ (by omega)
    have h2 : (min r1 18423 - 9229) * 850 ≤ (min r2 18423 - 9229) * 850 := Nat.mul_le_mul_right _ (by omega)
    have h3 : (r1 - 18423) * 1360 ≤ (r2 - 18423) * 1360 := Nat.mul_le_mul_right _ (by omega)
    exact Nat.add_le_add (Nat.add_le_add h1 h2) h3
  · dsimp only; exact Nat.mul_le_mul_right _ h
  · dsimp only; exact Nat.mul_le_mul_right _ h

theorem taxe_salaires_50k_salary_exact :
    taxeSalairesBruteIndivTT .metropole 50000 / 100 = 546819 := by decide

end ImpotsLean.Rules.TaxeSalaires
