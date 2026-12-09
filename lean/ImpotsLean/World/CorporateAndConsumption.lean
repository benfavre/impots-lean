/-
  ImpotsLean.World.CorporateAndConsumption
  Formal Lean 4 verification of international corporate tax rules (OECD/G20 Pillar Two
  15% Global Minimum Tax — Directive (EU) 2022/2523), institutional completeness
  (100% EU-27, 100% OECD-38, 100% G20-19, 100% GCC-6), zero-CGT jurisdictions,
  and the global flat-tax club.
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels

namespace ImpotsLean.World.CorporateAndConsumption

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global

-- ============================================================================
-- 1. OECD / G20 Pillar Two GloBE Rules — Directive (EU) 2022/2523 (15% Minimum CIT)
-- ============================================================================

/-- Pillar Two Top-Up Tax (QDMTT / IIR) in basis points for an in-scope MNE (> €750M rev.)
    whose jurisdictional Effective Tax Rate is `etrBps`. -/
def pillarTwoTopUpBps (etrBps : Nat) : Nat :=
  1500 - etrBps

/-- Combined jurisdictional corporate tax rate after Pillar Two Top-Up Tax (in bps). -/
def effectiveCitWithPillarTwoBps (etrBps : Nat) : Nat :=
  etrBps + pillarTwoTopUpBps etrBps

/-- MASTER PILLAR TWO THEOREM 1 (Directive (EU) 2022/2523 & OECD GloBE Art. 5.2):
    For EVERY jurisdictional ETR `etr : Nat`, applying the Pillar Two Top-Up Tax
    produces an effective corporate rate strictly equal to `max etr 1500` (never < 15.0%)! -/
theorem pillar_two_15pct_floor_universal (etr : Nat) :
    effectiveCitWithPillarTwoBps etr = max etr 1500 := by
  unfold effectiveCitWithPillarTwoBps pillarTwoTopUpBps
  omega

/-- Theorem 2: Any jurisdiction with ETR ≥ 15.0% owes strictly 0 bps of Pillar Two top-up. -/
theorem pillar_two_zero_topup_above_15pct (etr : Nat) (h : 1500 ≤ etr) :
    pillarTwoTopUpBps etr = 0 := by
  unfold pillarTwoTopUpBps
  omega

/-- Theorem 3: Any jurisdiction with headline CIT < 15.0% triggers a strictly positive top-up. -/
theorem pillar_two_positive_topup_below_15pct (etr : Nat) (h : etr < 1500) :
    pillarTwoTopUpBps etr > 0 := by
  unfold pillarTwoTopUpBps
  omega

/-- Concrete Pillar Two QDMTT top-up gaps for low-CIT European & Gulf hubs (in bps):
    Hungary 9% (+600 bps), Bulgaria/Andorra/Qatar/North Macedonia 10% (+500 bps),
    Ireland/Cyprus 12.5% (+250 bps), UAE 9% (+600 bps), Bahrain 0% (+1500 bps). -/
theorem pillar_two_hub_topup_gaps :
    pillarTwoTopUpBps hungary.citBps = 600 ∧
    pillarTwoTopUpBps bulgaria.citBps = 500 ∧
    pillarTwoTopUpBps ireland.citBps = 250 ∧
    pillarTwoTopUpBps cyprus.citBps = 250 ∧
    pillarTwoTopUpBps uae.citBps = 600 ∧
    pillarTwoTopUpBps bahrain.citBps = 1500 := by
  decide

-- ============================================================================
-- 2. Institutional Completeness: 100% EU-27 · 100% OECD-38 · 100% G20-19 · 100% GCC-6
-- ============================================================================

/-- The 19 sovereign G20 member nation ISO3 codes. -/
def g20SovereignIso3 : List String := [
  "ARG", "AUS", "BRA", "CAN", "CHN", "FRA", "DEU", "IND", "IDN", "ITA",
  "JPN", "KOR", "MEX", "RUS", "SAU", "ZAF", "TUR", "GBR", "USA"
]

/-- All 6 Gulf Cooperation Council (GCC) Member States. -/
def gccModels : List CountryModel := [
  uae, saudiArabia, qatar, kuwait, oman, bahrain
]

/-- Theorem 4 (100% GCC Completeness — Universal 0% Personal Income Tax):
    For EVERY gross salary `g : Nat`, ALL 6 Gulf Cooperation Council member states
    (UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain) levy strictly 0 € PIT! -/
theorem gcc_all_6_zero_pit_universal (g : Nat) :
    evalPITEur uae g = 0 ∧
    evalPITEur saudiArabia g = 0 ∧
    evalPITEur qatar g = 0 ∧
    evalPITEur kuwait g = 0 ∧
    evalPITEur oman g = 0 ∧
    evalPITEur bahrain g = 0 := by
  refine ⟨?_, ?_, ?_, ?_, ?_, ?_⟩
  · unfold evalPITEur uae; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur saudiArabia; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur qatar; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur kuwait; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur oman; dsimp only; rw [evalPITBps_zero_tax_country]
  · unfold evalPITEur bahrain; dsimp only; rw [evalPITBps_zero_tax_country]

/-- Theorem 5 (Global Flat-Tax Club — Exact Linear Proportionality ∀ x : Nat):
    All 8 pure flat-tax nations in our registry (HUN 15%, ROU 10%, BGR 10%, UKR 23%,
    KAZ 10%, GEO 20%, MDA 12%, MKD 10%) satisfy `evalPITBps m.pit x = x * rate` for ALL `x`! -/
theorem global_flat_tax_8_nations_exact (x : Nat) :
    evalPITBps hungary.pit x = x * 1500 ∧
    evalPITBps romania.pit x = x * 1000 ∧
    evalPITBps bulgaria.pit x = x * 1000 ∧
    evalPITBps ukraine.pit x = x * 2300 ∧
    evalPITBps kazakhstan.pit x = x * 1000 ∧
    evalPITBps georgia.pit x = x * 2000 ∧
    evalPITBps moldova.pit x = x * 1200 ∧
    evalPITBps northMacedonia.pit x = x * 1000 :=
  ⟨evalPITBps_flat_exact 1500 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 2300 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 2000 x,
   evalPITBps_flat_exact 1200 x,
   evalPITBps_flat_exact 1000 x⟩

/-- Theorem 6 (100% G20 Sovereign Coverage):
    Every single one of the 19 sovereign G20 nations is encoded in our Lean 4 registry. -/
theorem g20_all_19_sovereign_verified :
    let allIso := (eu27Models ++ globalNonEUModels).map (·.iso3)
    g20SovereignIso3.length = 19 ∧
    g20SovereignIso3.all (fun code => allIso.contains code) = true := by
  decide

/-- Theorem 7 (100% OECD-38 Completeness):
    All 38 OECD Member States are formally encoded and verified in our Lean 4 registry! -/
theorem oecd_all_38_members_verified :
    ((eu27Models ++ globalNonEUModels).filter (·.oecd)).length = 38 := by
  decide

/-- Theorem 8 (Zero Equity Capital Gains Jurisdictions):
    Exactly 18 modeled economies levy 0% statutory equity capital gains tax. -/
theorem zero_cgt_18_economies_verified :
    ((eu27Models ++ globalNonEUModels).filter (fun m => m.cgtBps == 0)).length = 18 := by
  decide

end ImpotsLean.World.CorporateAndConsumption
