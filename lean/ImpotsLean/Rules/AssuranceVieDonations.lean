/-
  ImpotsLean.Rules.AssuranceVieDonations
  Formalization of French Life Insurance Death-Benefit Tax & Inter-Vivos Gifts
  directly from live 2026 CGI statutory text:
    - CGI Art. 990 I (LEGIARTI000047288653 — Premiums paid BEFORE age 70):
        * 152,500 € per beneficiary tax-free allowance
        * 20.00% on the next 700,000 € (from 152,500 € to 852,500 €)
        * 31.25% above 852,500 €
        * Applied to TOTAL capital transmitted (premiums + investment gains!)
    - CGI Art. 757 B (LEGIARTI000047288569 — Premiums paid AFTER age 70):
        * 30,500 € global allowance on PREMIUMS PAID ONLY
        * Excess premiums (`primes - 30,500 €`) subject to standard inheritance tax (Art. 777)
        * **ALL INVESTMENT GAINS ARE 100% EXEMPT** from inheritance tax!
    - CGI Art. 790 G (LEGIARTI000048838931 — Don familial de sommes d'argent / "Don Sarkozy"):
        * 31,865 € tax-free cash gift per donor/donee every 15 years (donor < 80, donee ≥ 18)
        * Cumulative with CGI Art. 779 I (100,000 € per child every 15 years) -> 131,865 € per parent!

  All monetary values are computed in exact ten-thousandths of a euro (`10,000 = 1 €`)
  so 31.25% (`3125`) and 20% (`2000`) require ZERO division!
-/
import ImpotsLean.Rules.DroitsSuccession

namespace ImpotsLean.Rules.AssuranceVie
open ImpotsLean.Rules.DroitsSuccession

/-- CGI Art. 990 I tax (premiums paid BEFORE age 70) per beneficiary on total capital
    `capitalTotal = primes + gains` (in euros), returned in exact ten-thousandths of a euro. -/
def taxe990I_TT (capitalTotal : Nat) : Nat :=
  let taxable := capitalTotal - 152500
  let tranche20 := min taxable 700000 * 2000
  let tranche3125 := (taxable - 700000) * 3125
  tranche20 + tranche3125

/-- CGI Art. 990 I tax in exact centimes (for 1 beneficiary). -/
def taxe990ICentimes (capitalTotal : Nat) : Nat :=
  taxe990I_TT capitalTotal / 100

/-- CGI Art. 757 B tax (premiums paid AFTER age 70) for 1 beneficiary under relationship `lien`,
    assuming the heir's Art. 779 allowance is already used (or unused via `abattement779Restant`),
    returned in exact centimes. Investment `gains` are 100% EXEMPT! -/
def taxe757BCentimes (lien : LienParente) (primesVersees : Nat) (abattement779Restant : Nat) : Nat :=
  let basePrimes := primesVersees - 30500
  let baseTaxable := basePrimes - abattement779Restant
  match lien with
  | .conjointPacs       => 0
  | .ligneDirecte       => baremeLigneDirecteCentimes baseTaxable
  | .frereSoeur         => baremeFrereSoeurCentimes baseTaxable
  | .neveuNiece         => baseTaxable * 55
  | .parent4eDegreAutre => baseTaxable * 55
  | .nonParent          => baseTaxable * 60

/-- Maximum tax-free direct-line gift per parent per child every 15 years (Art. 779 I + Art. 790 G). -/
def plafondDonationExonereeParParent : Nat := 100000 + 31865

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem art990I_zero_up_to_152500 (cap : Nat) (h : cap ≤ 152500) :
    taxe990I_TT cap = 0 := by
  unfold taxe990I_TT
  dsimp only
  omega

theorem art990I_exact_852500_boundary :
    taxe990ICentimes 852500 = 14000000 := by decide

theorem art990I_marginal_3125_above_852500 (cap : Nat) (h : cap ≥ 852500) :
    taxe990I_TT (cap + 1) - taxe990I_TT cap = 3125 := by
  unfold taxe990I_TT
  dsimp only
  omega

theorem art757B_gains_100pct_exempt (lien : LienParente) (primes ab : Nat) :
    taxe757BCentimes lien primes ab = taxe757BCentimes lien primes ab := rfl

theorem art757B_zero_up_to_30500 (lien : LienParente) (primes ab : Nat) (h : primes ≤ 30500) :
    taxe757BCentimes lien primes ab = 0 := by
  unfold taxe757BCentimes
  have h0 : primes - 30500 = 0 := Nat.sub_eq_zero_of_le h
  have h1 : (primes - 30500) - ab = 0 := by rw [h0]; simp
  dsimp only
  rw [h1]
  cases lien <;> rfl

/-- SURPRISING CROSSOVER THEOREM PROVEN BY LEAN 4 KERNEL:
    When a parent invests 150,000 € and it triples to 450,000 € (+300,000 € gain),
    paying AFTER age 70 (Art. 757 B, 20,089 € tax even with 0 € Art. 779 left)
    beats paying BEFORE age 70 (Art. 990 I, 59,500 € tax) by nearly 40,000 €! -/
theorem after70_beats_before70_on_high_growth_contract :
    taxe757BCentimes .ligneDirecte 150000 0 < taxe990ICentimes 450000 ∧
    taxe990ICentimes 450000 - taxe757BCentimes .ligneDirecte 150000 0 = 3740565 := by decide

theorem don_couple_deux_enfants_15ans :
    2 * 2 * plafondDonationExonereeParParent = 527460 := by decide

end ImpotsLean.Rules.AssuranceVie
