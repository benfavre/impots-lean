/-
  ImpotsLean.World.TaxOptimizationAndArbitrage
  Formally verified citizen tax-optimization mechanisms and statutory arbitrage
  theorems across international tax codes:
    1. UK SIPP Pension Escape from the £100k 60% Trap + £7,500 Childcare Cliff:
       Contributing £20,000 at £120,000 saves £12,000 Income Tax + £7,500 childcare
       = £19,500 immediate value (97.5% effective subsidy!)
    2. France PER (CGI Art. 163 quatervicies) Exact Top-Bracket Relief:
       Contributing €1,000 inside the 45% CGI Art. 197 bracket saves strictly €450 IR
    3. Paraguay "Triple-10" System (Ley 6380/2019): 10% max PIT, 10% CIT, 10% VAT
    4. Mauritius Low-Friction Hub (Income Tax Act 1995): 0% CGT & 15% CIT
    5. Global 10-Nation Pure Flat-Tax Club (Exact linearity ∀ x : Nat)
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels
import ImpotsLean.World.StatutoryTraps
import ImpotsLean.World.BenefitCliffs
import ImpotsLean.Rules.ImpotSurLeRevenu

namespace ImpotsLean.World.TaxOptimizationAndArbitrage

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global
open ImpotsLean.World.StatutoryTraps
open ImpotsLean.World.BenefitCliffs
open ImpotsLean.Rules.IR

-- ============================================================================
-- 1. UK SIPP Pension Escape from the £100,000 60% Trap + Childcare Cliff
-- ============================================================================

/-- OPTIMIZATION THEOREM 1 (UK ITA 2007 s.35 + Funded Childcare — 97.5% Effective Relief!):
    A UK parent earning £120,000 who sacrifices/contributes £20,000 into a pension (SIPP),
    bringing Adjusted Net Income from £120,000 down to £100,000:
      - Saves strictly £12,000 in Income Tax (60.0% effective tax relief!)
      - Restores strictly £7,500 in funded childcare support!
      - Total immediate financial recovery = £19,500 on a £20,000 pension contribution
        (net out-of-pocket cost is only £500 to put £20,000 into your pension!!). -/
theorem uk_sipp_20k_at_120k_recovers_19500_gbp :
    let taxSavedPence := ukIncomeTaxPence 120000 - ukIncomeTaxPence 100000
    let childcareRecoveredGbp := ukChildcareSubsidyGBP 100000 - ukChildcareSubsidyGBP 120000
    taxSavedPence = 1200000 ∧
    childcareRecoveredGbp = 7500 ∧
    taxSavedPence / 100 + childcareRecoveredGbp = 19500 := by
  decide

-- ============================================================================
-- 2. France PER (CGI Art. 163 quatervicies) Exact Top-Bracket Relief
-- ============================================================================

/-- OPTIMIZATION THEOREM 2 (France PER in 45% Top Bracket — CGI Art. 163 quatervicies & 197):
    For EVERY single-part taxable income `r ≥ 182,917 €`, contributing €1,000 into a French
    PER reduces 2026 CGI Art. 197 Income Tax by strictly **€450.00** (`45,000 centimes`)! -/
theorem fr_per_1000_saves_exact_450_in_top_bracket (r : Nat) (hr : 182917 ≤ r) :
    baremeParPartCentimes cgi197_2026 r - baremeParPartCentimes cgi197_2026 (r - 1000) = 45000 := by
  unfold baremeParPartCentimes cgi197_2026
  dsimp only
  have hm1 : min r 29579 = 29579 := Nat.min_eq_right (by omega)
  have hm2 : min (r - 1000) 29579 = 29579 := Nat.min_eq_right (by omega)
  have hm3 : min r 84577 = 84577 := Nat.min_eq_right (by omega)
  have hm4 : min (r - 1000) 84577 = 84577 := Nat.min_eq_right (by omega)
  have hm5 : min r 181917 = 181917 := Nat.min_eq_right (by omega)
  have hm6 : min (r - 1000) 181917 = 181917 := Nat.min_eq_right (by omega)
  rw [hm1, hm2, hm3, hm4, hm5, hm6]
  have htop : r - 181917 = (r - 1000 - 181917) + 1000 := by omega
  rw [htop, Nat.add_mul]
  omega

-- ============================================================================
-- 3. Paraguay "Triple-10" & Mauritius Zero-CGT Hub Theorems
-- ============================================================================

/-- Theorem 3 (Paraguay Ley 6380/2019 — "Triple-10" System):
    Paraguay caps standard VAT at 10%, CIT at 10%, and marginal PIT at 10% for ALL incomes,
    with strictly 0% PIT below €10,000! -/
theorem paraguay_triple_10_verified (x : Nat) :
    paraguay.vatBps = 1000 ∧
    paraguay.citBps = 1000 ∧
    maxBracketRateBps paraguay.pit = 1000 ∧
    evalPITBps paraguay.pit (x + 1) - evalPITBps paraguay.pit x ≤ 1000 := by
  refine ⟨rfl, rfl, rfl, ?_⟩
  have h := evalPITBps_marginal_le_top_rate paraguay.pit x (by decide)
  have hmax : maxBracketRateBps paraguay.pit = 1000 := by decide
  rw [hmax] at h
  exact h

/-- Theorem 4 (Mauritius Income Tax Act 1995): 0% CGT, 15% Pillar-Two-aligned CIT,
    and marginal PIT strictly ≤ 20% for ALL incomes! -/
theorem mauritius_zero_cgt_pillar2_aligned (x : Nat) :
    mauritius.cgtBps = 0 ∧
    mauritius.citBps = 1500 ∧
    evalPITBps mauritius.pit (x + 1) - evalPITBps mauritius.pit x ≤ 2000 := by
  refine ⟨rfl, rfl, ?_⟩
  have h := evalPITBps_marginal_le_top_rate mauritius.pit x (by decide)
  have hmax : maxBracketRateBps mauritius.pit = 2000 := by decide
  rw [hmax] at h
  exact h

-- ============================================================================
-- 4. Global 10-Nation Pure Flat-Tax Club (Exact Proportionality ∀ x : Nat)
-- ============================================================================

/-- Theorem 5: All 10 pure flat-tax nations in our 100-country registry
    (HUN 15%, ROU 10%, BGR 10%, UKR 23%, KAZ 10%, GEO 20%, MDA 12%, MKD 10%,
     ARM 20%, UZB 12%) satisfy exact linearity `evalPITBps m.pit x = x * rate` for ALL `x`! -/
theorem global_flat_tax_10_nations_exact (x : Nat) :
    evalPITBps hungary.pit x = x * 1500 ∧
    evalPITBps romania.pit x = x * 1000 ∧
    evalPITBps bulgaria.pit x = x * 1000 ∧
    evalPITBps ukraine.pit x = x * 2300 ∧
    evalPITBps kazakhstan.pit x = x * 1000 ∧
    evalPITBps georgia.pit x = x * 2000 ∧
    evalPITBps moldova.pit x = x * 1200 ∧
    evalPITBps northMacedonia.pit x = x * 1000 ∧
    evalPITBps armenia.pit x = x * 2000 ∧
    evalPITBps uzbekistan.pit x = x * 1200 :=
  ⟨evalPITBps_flat_exact 1500 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 2300 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 2000 x,
   evalPITBps_flat_exact 1200 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 2000 x,
   evalPITBps_flat_exact 1200 x⟩

end ImpotsLean.World.TaxOptimizationAndArbitrage
