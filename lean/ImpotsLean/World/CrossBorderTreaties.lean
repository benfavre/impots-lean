/-
  ImpotsLean.World.CrossBorderTreaties
  Formal Lean 4 verification of international cross-border tax treaties,
  double-taxation relief mechanisms, and sovereign tax ceilings:
    1. OECD Model Tax Convention Art. 23B (Ordinary Foreign Tax Credit Method)
    2. 1963 Franco-Monegasque Tax Convention Art. 7 (French national asymmetry)
    3. Hong Kong Inland Revenue Ordinance Cap. 112 s.13 (15% Standard-Rate Ceiling)
    4. Andorra Llei 5/2014 IRPF (0% ≤ €24k, ≤ 10% universal marginal ceiling)
    5. Sovereign Zero-PIT Quartet (UAE, Monaco, Saudi Arabia, Qatar)
    6. Germany SGB VI BBG vs France uncapped SS high-income crossover (€180k)
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels

namespace ImpotsLean.World.CrossBorderTreaties

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global

-- ============================================================================
-- 1. OECD Model Tax Convention Art. 23B — Ordinary Foreign Tax Credit Method
-- ============================================================================

/-- Combined tax paid across source state (`srcTax`) and residence state (`resTax`)
    under the OECD Model Tax Convention Article 23B ordinary foreign tax credit:
    the residence state grants a credit up to `min srcTax resTax`, leaving residual
    residence tax `resTax - srcTax` (truncated at 0 in `Nat`). -/
def oecdArt23BTotalTax (srcTax resTax : Nat) : Nat :=
  srcTax + (resTax - srcTax)

/-- Residual tax payable in the residence state after applying OECD Art. 23B credit. -/
def oecdArt23BResidualTax (srcTax resTax : Nat) : Nat :=
  resTax - srcTax

/-- MASTER TREATY THEOREM 1 (OECD Model Convention Art. 23B):
    For ALL source tax `srcTax` and residence tax `resTax`, total combined tax under
    the ordinary credit method equals STRICTLY `max srcTax resTax`!
    Consequence: bilateral double taxation is mathematically impossible, and the
    taxpayer ALWAYS pays exactly the higher of the two states' tax liabilities. -/
theorem oecd_art23b_total_equals_max (srcTax resTax : Nat) :
    oecdArt23BTotalTax srcTax resTax = max srcTax resTax := by
  unfold oecdArt23BTotalTax
  omega

/-- Theorem 2: OECD Art. 23B strictly eliminates double taxation (`total ≤ src + res`). -/
theorem oecd_art23b_eliminates_double_tax (srcTax resTax : Nat) :
    oecdArt23BTotalTax srcTax resTax ≤ srcTax + resTax := by
  unfold oecdArt23BTotalTax
  omega

/-- Theorem 3: Whenever source-country tax ≥ residence-country tax, residual residence
    tax is identically 0 and total tax equals `srcTax`. -/
theorem oecd_art23b_zero_residual_when_source_higher (srcTax resTax : Nat) (h : resTax ≤ srcTax) :
    oecdArt23BResidualTax srcTax resTax = 0 ∧
    oecdArt23BTotalTax srcTax resTax = srcTax := by
  unfold oecdArt23BResidualTax oecdArt23BTotalTax
  omega

/-- Theorem 4: OECD Art. 23B total tax is monotonically non-decreasing in both states' taxes. -/
theorem oecd_art23b_monotone (s1 s2 r1 r2 : Nat) (hs : s1 ≤ s2) (hr : r1 ≤ r2) :
    oecdArt23BTotalTax s1 r1 ≤ oecdArt23BTotalTax s2 r2 := by
  unfold oecdArt23BTotalTax
  omega

-- ============================================================================
-- 2. 1963 Franco-Monegasque Tax Convention (Art. 7) — Nationality Asymmetry
-- ============================================================================

/-- Personal Income Tax for a Monaco resident under the 1963 Convention (Art. 7):
    - Non-French nationals: 0% Monaco PIT (`evalPITEur monaco gross = 0`)
    - French nationals (who moved to Monaco after 1957): taxed under French CGI Art. 197! -/
def monacoResidentPITEur (gross : Nat) (isFrenchNational : Bool) : Nat :=
  if isFrenchNational then evalPITEur france gross else evalPITEur monaco gross

/-- Theorem 5: Every non-French Monaco resident pays strictly 0 € PIT for ALL salaries. -/
theorem monaco_1963_non_french_zero_pit (g : Nat) :
    monacoResidentPITEur g false = 0 := by
  unfold monacoResidentPITEur evalPITEur monaco
  simp [evalPITBps_zero_tax_country]

/-- Theorem 6: On a 100,000 € gross salary, a French national in Monaco pays > 15,000 €
    French IR under the 1963 Convention, whereas a non-French resident pays 0 €. -/
theorem monaco_1963_french_national_asymmetry_at_100k :
    monacoResidentPITEur 100000 false = 0 ∧
    monacoResidentPITEur 100000 true > 15000 := by
  decide

-- ============================================================================
-- 3. Hong Kong Inland Revenue Ordinance (Cap. 112 s.13) — 15% Standard-Rate Cap
-- ============================================================================

/-- Hong Kong progressive Salaries Tax schedule (in bps-EUR, with 17% top progressive rate
    above €40,000 net chargeable income). -/
def hkProgressiveBrackets : List Bracket :=
  [⟨some 16000, 0⟩, ⟨some 22000, 200⟩, ⟨some 28000, 600⟩, ⟨some 34000, 1000⟩, ⟨some 40000, 1400⟩, ⟨none, 1700⟩]

/-- Hong Kong Cap. 112 s.13 dual computation (bps-EUR):
    taxpayer pays the LOWER of progressive rates (up to 17%) or flat 15% standard rate! -/
def hkSalariesTaxBps (netIncome : Nat) : Nat :=
  min (evalPITBps hkProgressiveBrackets netIncome) (netIncome * 1500)

/-- Theorem 7 (Hong Kong Cap. 112 s.13 Universal Ceiling):
    For EVERY income level `∀ inc : Nat`, Hong Kong Salaries Tax NEVER exceeds 15.0%
    even though the top progressive marginal bracket is 17.0%! -/
theorem hk_salaries_tax_never_exceeds_15pct (inc : Nat) :
    hkSalariesTaxBps inc ≤ inc * 1500 := by
  unfold hkSalariesTaxBps
  exact Nat.min_le_right _ _

/-- Theorem 8: At 250,000 € income, Hong Kong's 15% standard-rate cap strictly beats
    the 17% progressive scale and saves tax! -/
theorem hk_standard_rate_cap_activates_at_250k :
    hkSalariesTaxBps 250000 = 250000 * 1500 ∧
    hkSalariesTaxBps 250000 < evalPITBps hkProgressiveBrackets 250000 := by
  decide

-- ============================================================================
-- 4. Andorra Llei 5/2014 IRPF — Europe's Lowest Progressive Ceiling (10%)
-- ============================================================================

/-- Theorem 9 (Andorra Llei 5/2014): Zero IRPF for ALL taxable incomes ≤ 24,000 €. -/
theorem andorra_zero_below_24k (x : Nat) (h : x ≤ 24000) :
    evalPITBps andorra.pit x = 0 := by
  simp only [evalPITBps, andorra, evalBracketsAux, evalBracketSlice]
  omega

/-- Theorem 10 (Andorra Llei 5/2014): Marginal IRPF NEVER exceeds 10.0% (1,000 bps). -/
theorem andorra_marginal_le_10pct (x : Nat) :
    evalPITBps andorra.pit (x + 1) - evalPITBps andorra.pit x ≤ 1000 := by
  have h := evalPITBps_marginal_le_top_rate andorra.pit x (by decide)
  have hmax : maxBracketRateBps andorra.pit = 1000 := by decide
  rw [hmax] at h
  exact h

-- ============================================================================
-- 5. Sovereign Zero-PIT Quartet (UAE, Monaco, Saudi Arabia, Qatar)
-- ============================================================================

/-- Theorem 11: For EVERY gross salary `g : Nat`, UAE, Monaco (non-FR), Saudi Arabia,
    and Qatar all levy strictly 0 € Personal Income Tax! -/
theorem zero_pit_quartet_universal (g : Nat) :
    evalPITEur uae g = 0 ∧
    evalPITEur monaco g = 0 ∧
    evalPITEur saudiArabia g = 0 ∧
    evalPITEur qatar g = 0 := by
  refine ⟨?_, ?_, ?_, ?_⟩
  · unfold evalPITEur uae; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur monaco; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur saudiArabia; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur qatar; dsimp only; rw [evalPITBps_zero_tax_country]

/-- Theorem 12: Qatar levies strictly 0 € PIT, 0 € employee SS, 0 € employer SS, and 0% VAT. -/
theorem qatar_zero_labor_and_vat_universal (g : Nat) :
    qatar.vatBps = 0 ∧
    evalEmpSSEur qatar g = 0 ∧
    evalErSSEur qatar g = 0 ∧
    evalNetEur qatar g = g := by
  have h1 : evalEmpSSEur qatar g = 0 := by unfold evalEmpSSEur qatar cappedBase; simp
  have h2 : evalErSSEur qatar g = 0 := by unfold evalErSSEur qatar cappedBase; simp
  have h3 : evalPITEur qatar g = 0 := by unfold evalPITEur qatar; dsimp only; rw [evalPITBps_zero_tax_country]
  refine ⟨rfl, h1, h2, ?_⟩
  unfold evalNetEur; rw [h1, h3]; omega

-- ============================================================================
-- 6. Cross-Country Crossover: Germany BBG Cap vs France Uncapped Social Charges
-- ============================================================================

/-- Theorem 13 (High-Income France vs Germany Crossover):
    At 180,000 € gross salary, Germany's 96,600 € BBG social security cap yields a
    strictly LOWER employer Superbrut AND strictly HIGHER net take-home pay than
    France's uncapped social contributions! -/
theorem germany_vs_france_bbg_crossover_at_180k :
    evalSuperbrutEur germany 180000 < evalSuperbrutEur france 180000 ∧
    evalNetEur germany 180000 > evalNetEur france 180000 := by
  decide

/-- Theorem 14 (Switzerland vs France & Belgium at 60k € and 100k €):
    Switzerland delivers strictly higher nominal net pay than both France and Belgium
    at both 60,000 € and 100,000 € gross salaries. -/
theorem switzerland_nominal_net_beats_fr_and_be :
    evalNetEur switzerland 60000 > evalNetEur france 60000 ∧
    evalNetEur switzerland 60000 > evalNetEur belgium 60000 ∧
    evalNetEur switzerland 100000 > evalNetEur france 100000 ∧
    evalNetEur switzerland 100000 > evalNetEur belgium 100000 := by
  decide

end ImpotsLean.World.CrossBorderTreaties
