/-
  ImpotsLean.World.Registry
  Master Lean 4 verification registry unifying ALL 47 European (EU-27 + EFTA + UK)
  and major world tax models, proving universal mathematical invariants across every
  single jurisdiction in the registry with zero `sorry`s.
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels
import ImpotsLean.World.StatutoryTraps
import ImpotsLean.World.CrossBorderTreaties
import ImpotsLean.World.EuropeanTraps
import ImpotsLean.World.CorporateAndConsumption
import ImpotsLean.World.TaxOptimizationAndArbitrage

namespace ImpotsLean.World.Registry

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global

/-- Master list of all 100 Lean-verified sovereign tax models (27 EU + 73 Non-EU/World). -/
def allWorldModels : List CountryModel :=
  eu27Models ++ globalNonEUModels

/-- Helper: checks pairwise uniqueness of ISO3 codes across the registry. -/
def allUniqueStrings : List String → Bool
  | [] => true
  | s :: rest => !rest.contains s && allUniqueStrings rest

-- ============================================================================
-- Master Registry Kernel Theorems (Verified across ALL 100 Countries)
-- ============================================================================

/-- Theorem 1: Exactly 100 sovereign tax models registered (27 EU + 73 Non-EU/World). -/
theorem world_registry_exact_100 : allWorldModels.length = 100 := by decide

/-- Theorem 2: Exactly 27 EU-27 Member States (100% EU coverage). -/
theorem world_registry_eu27_complete :
    (allWorldModels.filter (·.eu27)).length = 27 := by decide

/-- Theorem 2b: Exactly 38 OECD Member States (100% OECD coverage). -/
theorem world_registry_oecd_38_complete :
    (allWorldModels.filter (·.oecd)).length = 38 := by decide

/-- Theorem 3: All 100 ISO3 country codes are pairwise distinct (no duplicates). -/
theorem world_registry_unique_iso3 :
    allUniqueStrings (allWorldModels.map (·.iso3)) = true := by decide

/-- Theorem 4: Every single one of the 100 models passes statutory well-formedness
    (strictly ascending brackets, non-decreasing rates ≤ 100%, valid SS/VAT/CIT/CGT). -/
theorem world_registry_all_100_well_formed :
    allWorldModels.all CountryModel.isWellFormedBool = true := by
  unfold allWorldModels
  rw [List.all_append, eu27_all_well_formed, global_non_eu_all_well_formed]
  rfl

/-- Theorem 5: Universal PIT monotonicity holds for ALL 100 countries and ALL incomes `x ≤ y`. -/
theorem world_registry_all_100_pit_monotone (m : CountryModel) (_hm : m ∈ allWorldModels)
    (x y : Nat) (h : x ≤ y) :
    evalPITBps m.pit x ≤ evalPITBps m.pit y :=
  evalPITBps_mono m.pit x y h

/-- Theorem 6: Universal employee social-security monotonicity holds for ALL 100 countries. -/
theorem world_registry_all_100_emp_ss_monotone (m : CountryModel) (_hm : m ∈ allWorldModels)
    (g1 g2 : Nat) (h : g1 ≤ g2) :
    evalEmpSSEur m g1 ≤ evalEmpSSEur m g2 :=
  evalEmpSSEur_mono m g1 g2 h

/-- Theorem 7: Universal marginal PIT bound — for EVERY country in the 100-country registry
    and EVERY taxable income `x : Nat`, earning `+1 €` NEVER adds more than that country's
    statutory top bracket rate! -/
theorem world_registry_all_100_marginal_le_top (m : CountryModel) (hm : m ∈ allWorldModels)
    (x : Nat) :
    evalPITBps m.pit (x + 1) - evalPITBps m.pit x ≤ maxBracketRateBps m.pit := by
  have hall := world_registry_all_100_well_formed
  rw [List.all_eq_true] at hall
  have hwf := hall m hm
  unfold CountryModel.isWellFormedBool at hwf
  simp only [Bool.and_eq_true] at hwf
  exact evalPITBps_marginal_le_top_rate m.pit x hwf.1.1.1.1.1.2

/-- Theorem 8: For ALL 100 countries, zero gross income always yields 0 € PIT. -/
theorem world_registry_all_100_zero_gross_zero_pit (m : CountryModel) (_hm : m ∈ allWorldModels) :
    evalPITEur m 0 = 0 :=
  evalPITEur_zero_gross m

/-- Theorem 9: For ALL 100 countries and ALL gross salaries, net take-home pay ≤ gross. -/
theorem world_registry_all_100_net_le_gross (m : CountryModel) (_hm : m ∈ allWorldModels)
    (g : Nat) :
    evalNetEur m g ≤ g :=
  evalNetEur_le_gross m g

/-- Theorem 10: For EVERY capped-SS country in the 100-country registry (55 countries with
    `ssCapEur > 0`), marginal employee & employer SS drops strictly to 0 € above the cap! -/
theorem world_registry_capped_ss_count :
    (allWorldModels.filter (fun m => decide (m.ssCapEur > 0))).length = 55 := by decide

theorem world_registry_capped_ss_zero_marginal (m : CountryModel) (_hm : m ∈ allWorldModels)
    (hcap : m.ssCapEur > 0) (g : Nat) (hg : g ≥ m.ssCapEur) :
    evalEmpSSEur m (g + 1) = evalEmpSSEur m g ∧
    evalErSSEur m (g + 1) = evalErSSEur m g :=
  ⟨evalEmpSSEur_flat_above_cap m g hcap hg,
   evalErSSEur_flat_above_cap m g hcap hg⟩

/-- Theorem 11: Every single country in the 100-country registry yields strictly positive
    net take-home pay (> 25,000 €/yr) on a 60,000 € gross salary (non-confiscation check). -/
private theorem eu27_non_confiscatory_at_60k :
    eu27Models.all (fun m => decide (evalNetEur m 60000 > 25000)) = true := by decide

private theorem global_p1_non_confiscatory_at_60k :
    globalNonEUModelsPart1.all (fun m => decide (evalNetEur m 60000 > 25000)) = true := by decide

private theorem global_p2_non_confiscatory_at_60k :
    globalNonEUModelsPart2.all (fun m => decide (evalNetEur m 60000 > 25000)) = true := by decide

theorem world_registry_all_100_non_confiscatory_at_60k :
    allWorldModels.all (fun m => decide (evalNetEur m 60000 > 25000)) = true := by
  unfold allWorldModels globalNonEUModels
  rw [List.all_append, List.all_append, eu27_non_confiscatory_at_60k,
      global_p1_non_confiscatory_at_60k, global_p2_non_confiscatory_at_60k]
  rfl

end ImpotsLean.World.Registry
