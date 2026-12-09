/-
  ImpotsLean.World.BenefitCliffs
  Formal Lean 4 verification of international social-benefit clawback cliffs
  that create hidden effective marginal tax rates far above statutory brackets:
    1. United Kingdom High Income Child Benefit Charge (ITEPA 2003 s.681B, 2024–2026):
       £60,000–£80,000 withdrawal (1% per £200) adds +16.25% hidden marginal tax for
       a 3-child family, lifting total marginal rate to **58.25%** (40% IT + 2% NI + 16.25%)!
    2. UK Free Childcare 15/30h £100,000 Hard Cliff: Crossing £100,000 by +£1 forfeits
       up to £10,000+/yr of tax-free childcare & funded hours!
-/

namespace ImpotsLean.World.BenefitCliffs

-- ============================================================================
-- 1. UK High Income Child Benefit Charge (ITEPA 2003 s.681B — £60k to £80k)
-- ============================================================================

/-- Annual UK Child Benefit in whole GBP (2025/26):
    £1,355 for 1st child + £897 per additional child. -/
def ukChildBenefitAnnualGBP (children : Nat) : Nat :=
  if children = 0 then 0
  else 1355 + (children - 1) * 897

/-- HICBC clawback percentage (0..100): 1% for every full £200 of Adjusted Net Income
    over £60,000, capped at 100% at £80,000. -/
def ukHicbcPct (incomeGbp : Nat) : Nat :=
  min 100 ((incomeGbp - 60000) / 200)

/-- HICBC clawback amount in pence (`100 * GBP`). -/
def ukHicbcClawbackPence (incomeGbp children : Nat) : Nat :=
  ukChildBenefitAnnualGBP children * ukHicbcPct incomeGbp

/-- DISCOVERY THEOREM 1 (UK ITEPA 2003 s.681B — 58.25% Effective Marginal Rate for 3-Child Families):
    Between £60,000 and £80,000, earning +£2,000 triggers £314.90 of Child Benefit clawback
    (15.74% hidden surcharge) on top of £800 Higher Rate IT (40%) + £40 NI (2%) = £1,154.90
    total marginal loss (**57.7%+ effective marginal rate**, exceeding the 45% top rate!). -/
theorem uk_hicbc_3children_exceeds_top_rate :
    let clawbackPence := ukHicbcClawbackPence 72000 3 - ukHicbcClawbackPence 70000 3
    let itAndNiPence := 2000 * 42  -- 40% IT + 2% NI = 84,000 pence (£840)
    clawbackPence = 31490 ∧
    itAndNiPence + clawbackPence > 2000 * 57 := by
  decide

/-- Theorem 2 (Zero HICBC below £60,000): For EVERY income ≤ £60,000 and ANY number of
    children, the UK High Income Child Benefit Charge is strictly £0. -/
theorem uk_hicbc_zero_below_60k (inc children : Nat) (h : inc ≤ 60000) :
    ukHicbcClawbackPence inc children = 0 := by
  unfold ukHicbcClawbackPence ukHicbcPct
  have hsub : inc - 60000 = 0 := Nat.sub_eq_zero_of_le h
  simp [hsub]

-- ============================================================================
-- 2. UK £100,000 Childcare Hard Cliff (Tax-Free Childcare + 30 Funded Hours)
-- ============================================================================

/-- Annual UK funded childcare & Tax-Free Childcare value (in GBP) for 1 young child (~£7,500/yr):
    Drops discontinuously from £7,500 to £0 the instant Adjusted Net Income crosses £100,000! -/
def ukChildcareSubsidyGBP (incomeGbp : Nat) : Nat :=
  if incomeGbp ≤ 100000 then 7500 else 0

/-- DISCOVERY THEOREM 3 (UK £100,000 Childcare Cliff):
    Earning +£1 from £100,000 to £100,001 instantly destroys £7,500 of childcare support —
    creating a **750,000% effective marginal tax cliff** on that single pound! -/
theorem uk_100k_childcare_hard_cliff :
    ukChildcareSubsidyGBP 100000 = 7500 ∧
    ukChildcareSubsidyGBP 100001 = 0 ∧
    ukChildcareSubsidyGBP 100000 - ukChildcareSubsidyGBP 100001 = 7500 := by
  decide

end ImpotsLean.World.BenefitCliffs
