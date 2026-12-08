/-
  ImpotsLean.Rules.DonationDemembrement
  Formalization of French Gift Tax with Usufruct / Bare-Ownership Splitting
  (Donation avec réserve d'usufruit / démembrement de propriété) from live 2026 CGI text:
    - CGI Art. 669 I (LEGIARTI000006310173):
        Statutory bare-ownership (nue-propriété) valuation as a function of donor age:
          * age < 21  : 10% nue-propriété (90% usufruit)
          * age < 31  : 20% nue-propriété (80% usufruit)
          * age < 41  : 30% nue-propriété (70% usufruit)
          * age < 51  : 40% nue-propriété (60% usufruit)
          * age < 61  : 50% nue-propriété (50% usufruit)
          * age < 71  : 60% nue-propriété (40% usufruit)
          * age < 81  : 70% nue-propriété (30% usufruit)
          * age < 91  : 80% nue-propriété (20% usufruit)
          * age ≥ 91  : 90% nue-propriété (10% usufruit)
    - CGI Art. 777 & 779 I: Direct-line gift schedule & 100,000 € abatement per parent / child / 15 yrs.
    - CGI Art. 790 G: Additional 31,865 € cash-gift exemption (donor < 80, donee ≥ 18).
-/
import ImpotsLean.Rules.DroitsSuccession

namespace ImpotsLean.Rules.DonationDemembrement
open ImpotsLean.Rules.DroitsSuccession

/-- CGI Art. 669 I bare-ownership (nue-propriété) percentage (10..90) by donor age in completed years. -/
def nueProprietePct (ageDonateur : Nat) : Nat :=
  if ageDonateur < 21 then 10
  else if ageDonateur < 31 then 20
  else if ageDonateur < 41 then 30
  else if ageDonateur < 51 then 40
  else if ageDonateur < 61 then 50
  else if ageDonateur < 71 then 60
  else if ageDonateur < 81 then 70
  else if ageDonateur < 91 then 80
  else 90

/-- CGI Art. 669 I usufruct percentage (10..90) by donor age. -/
def usufruitPct (ageDonateur : Nat) : Nat :=
  100 - nueProprietePct ageDonateur

/-- Taxable bare-ownership value (euros) of a property worth `valeurPleineEuros` given donor age. -/
def valeurNueProprieteEuros (valeurPleineEuros ageDonateur : Nat) : Nat :=
  (valeurPleineEuros * nueProprietePct ageDonateur) / 100

/-- Gift tax (centimes) for donating bare ownership of a `valeurPleineEuros` asset to one child
    (direct line, CGI Art. 669 + Art. 777 + Art. 779 I). -/
def droitsDonationNuePropLigneDirecteCentimes (valeurPleineEuros ageDonateur : Nat) : Nat :=
  droitsSuccessionCentimes .ligneDirecte (valeurNueProprieteEuros valeurPleineEuros ageDonateur)

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem art669_nue_propriete_le_90 (age : Nat) :
    nueProprietePct age ≤ 90 := by
  unfold nueProprietePct
  repeat (first | omega | split)

theorem art669_complementary_100pct (age : Nat) :
    usufruitPct age + nueProprietePct age = 100 := by
  have h := art669_nue_propriete_le_90 age
  unfold usufruitPct
  omega

theorem art669_nue_propriete_monotone (a1 a2 : Nat) (h : a1 ≤ a2) :
    nueProprietePct a1 ≤ nueProprietePct a2 := by
  -- Clean linear formula equivalence: `nueProprietePct a = 10 * min 9 ((a - 1) / 10)` for a ≥ 21
  have hclosed : ∀ a : Nat,
      nueProprietePct a = if a < 21 then 10 else 10 * min 9 ((a - 1) / 10) := by
    intro a
    unfold nueProprietePct
    by_cases h1 : a < 21
    · simp [h1]
    · by_cases h2 : a < 31
      · simp [h1, h2]; omega
      · by_cases h3 : a < 41
        · simp [h1, h2, h3]; omega
        · by_cases h4 : a < 51
          · simp [h1, h2, h3, h4]; omega
          · by_cases h5 : a < 61
            · simp [h1, h2, h3, h4, h5]; omega
            · by_cases h6 : a < 71
              · simp [h1, h2, h3, h4, h5, h6]; omega
              · by_cases h7 : a < 81
                · simp [h1, h2, h3, h4, h5, h6, h7]; omega
                · by_cases h8 : a < 91
                  · simp [h1, h2, h3, h4, h5, h6, h7, h8]; omega
                  · simp [h1, h2, h3, h4, h5, h6, h7, h8]; omega
  rw [hclosed a1, hclosed a2]
  split <;> split <;> omega

/-- KERNEL PROOF OF THE ART. 669 BIRTHDAY CLIFFS (+10 percentage points overnight!): -/
theorem art669_birthday_cliffs_10pct :
    nueProprietePct 50 = 40 ∧ nueProprietePct 51 = 50 ∧
    nueProprietePct 60 = 50 ∧ nueProprietePct 61 = 60 ∧
    nueProprietePct 70 = 60 ∧ nueProprietePct 71 = 70 ∧
    nueProprietePct 80 = 70 ∧ nueProprietePct 81 = 80 := by decide

/-- Donating bare ownership of a 500,000 € property to one child at age 61 vs 60 costs +10,000 € more! -/
theorem donation_500k_age_60_vs_61_cliff_10000_eur :
    droitsDonationNuePropLigneDirecteCentimes 500000 61 -
    droitsDonationNuePropLigneDirecteCentimes 500000 60 = 1000000 := by decide

/-- Donating bare ownership of a 200,000 € property before age 61 owes strictly ZERO tax (50% = 100k € = Art. 779 abatement). -/
theorem donation_200k_zero_tax_before_61 (age : Nat) (h : age < 61) :
    droitsDonationNuePropLigneDirecteCentimes 200000 age = 0 := by
  have hnp : nueProprietePct age ≤ 50 := by
    have hm := art669_nue_propriete_monotone age 60 (by omega)
    have h60 : nueProprietePct 60 = 50 := by decide
    omega
  have hval : valeurNueProprieteEuros 200000 age ≤ 100000 := by
    unfold valeurNueProprieteEuros
    omega
  unfold droitsDonationNuePropLigneDirecteCentimes
  exact ligneDirecte_zero_up_to_100k _ hval

end ImpotsLean.Rules.DonationDemembrement
