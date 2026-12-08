/-
  ImpotsLean.Rules.PER
  Formalization of the French Plan d'Épargne Retraite (PER) Tax Deduction & Arbitrage
  directly from live 2026 CGI Article 163 quatervicies (LEGIARTI000053542827) & 2026 PASS:
    - 2026 PASS (Plafond Annuel de la Sécurité Sociale): 48,060 €
    - Salaried individual deduction ceiling (Art. 163 quatervicies I-2-a):
        max(10% × PASS, 10% × min(netProIncome, 8 × PASS))
        * Statutory floor   : 4,806 € (10% × 48,060 €)
        * Statutory ceiling : 38,448 € (10% × 8 × 48,060 €)
    - Entry tax savings: `deductibleContribution × tmiEntry%`
    - Exit tax on capital withdrawal (contributions part): `deductibleContribution × tmiExit%`
    - Net fiscal arbitrage strictly positive iff `tmiExit < tmiEntry`!
-/

namespace ImpotsLean.Rules.PER

/-- Official 2026 PASS (Plafond Annuel de la Sécurité Sociale) in euros. -/
def pass2026Euros : Nat := 48060

/-- Statutory minimum annual PER deduction floor (10% × PASS = 4,806 €). -/
def plancherPER2026Euros : Nat := pass2026Euros / 10

/-- Statutory maximum annual PER deduction ceiling for employees (10% × 8 × PASS = 38,448 €). -/
def plafondMaxPER2026Euros : Nat := (8 * pass2026Euros) / 10

/-- CGI Art. 163 quatervicies annual deduction ceiling (euros) given annual net professional income `revProEuros`. -/
def plafondAnnuelPER2026 (revProEuros : Nat) : Nat :=
  let brut := (min revProEuros (8 * pass2026Euros)) / 10
  max plancherPER2026Euros brut

/-- Effective deductible contribution (euros) capped by annual ceiling + unused 3-year carry-forward. -/
def versementDeductibleEuros (versement revProEuros report3Ans : Nat) : Nat :=
  min versement (plafondAnnuelPER2026 revProEuros + report3Ans)

/-- Entry income-tax reduction (centimes) at marginal bracket `tmiEntreePct` (%). -/
def economieEntreeCentimes (deductibleEuros tmiEntreePct : Nat) : Nat :=
  deductibleEuros * tmiEntreePct

/-- Exit income tax (centimes) on the principal upon retirement withdrawal at `tmiSortiePct` (%). -/
def impotSortieCapitalCentimes (deductibleEuros tmiSortiePct : Nat) : Nat :=
  deductibleEuros * tmiSortiePct

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem per_2026_floor_and_ceiling_exact :
    plancherPER2026Euros = 4806 ∧ plafondMaxPER2026Euros = 38448 := by decide

theorem per_plafond_always_within_statutory_bounds (revPro : Nat) :
    4806 ≤ plafondAnnuelPER2026 revPro ∧ plafondAnnuelPER2026 revPro ≤ 38448 := by
  unfold plafondAnnuelPER2026 plancherPER2026Euros pass2026Euros
  dsimp only
  omega

theorem per_plafond_monotone (r1 r2 : Nat) (h : r1 ≤ r2) :
    plafondAnnuelPER2026 r1 ≤ plafondAnnuelPER2026 r2 := by
  unfold plafondAnnuelPER2026 plancherPER2026Euros pass2026Euros
  dsimp only
  omega

/-- Universal IFF: PER entry-vs-exit principal arbitrage yields a net tax gain iff `tmiSortie < tmiEntree`. -/
theorem per_tmi_arbitrage_strictly_wins_iff (d tmiEntree tmiSortie : Nat) (hd : 0 < d) :
    impotSortieCapitalCentimes d tmiSortie < economieEntreeCentimes d tmiEntree ↔
    tmiSortie < tmiEntree := by
  unfold impotSortieCapitalCentimes economieEntreeCentimes
  constructor
  · intro h
    exact Nat.lt_of_mul_lt_mul_left h
  · intro h
    exact Nat.mul_lt_mul_of_pos_left h hd

theorem per_tmi41_to_tmi30_saves_1100_per_10k :
    economieEntreeCentimes 10000 41 - impotSortieCapitalCentimes 10000 30 = 110000 := by decide

end ImpotsLean.Rules.PER
