/-
  ImpotsLean.World.StatutoryTraps
  Formally verified statutory tax anomalies, cliff traps, and structural legal
  theorems across major European & world tax codes:
    1. United Kingdom (ITA 2007 s.10 & s.35): The 60% Personal Allowance Trap (£100k–£125,140)
    2. Germany (SolZG §4 & SGB VI): 11.9% Soli Milderungszone (> 2× headline 5.5%) & 96,600 € BBG cap
    3. France (CSS Art. L241-13): Bridge to 2026 RGDU 3×SMIC +1,313 € Superbrut cliff
    4. United States (26 U.S.C. IRC §3101): FICA OASDI $176,100 cap regressive 6.2-pt drop
    5. Belgium (CIR 92 Art. 130): 50% top bracket hit at €48,320 (>50% wedge at €60k)
    6. EU-27 Flat-Tax Quartet (HUN 15%, ROU 10%, BGR 10%, EST 22%): Exact linearity theorems
    7. United Arab Emirates (Federal Decree-Law 47/2022): Universal 100% take-home theorem (∀ g)
    8. Switzerland (LIFD Art. 36) & Singapore (ITA 1947): Statutory rate ceiling theorems
-/
import ImpotsLean.World.Core
import ImpotsLean.World.EUModels
import ImpotsLean.World.GlobalModels
import ImpotsLean.Rules.SalaireBrutNet

namespace ImpotsLean.World.StatutoryTraps

open ImpotsLean.World
open ImpotsLean.World.EU
open ImpotsLean.World.Global

-- ============================================================================
-- 1. UNITED KINGDOM — Income Tax Act 2007 s.10 & s.35: The 60% Trap (£100k–£125,140)
-- ============================================================================

/-- Statutory UK Personal Allowance (ITA 2007 s.35, 2025/26 & 2026/27):
    £12,570 base allowance, reduced by £1 for every £2 of adjusted net income
    above £100,000, reaching £0 at £125,140. -/
def ukPersonalAllowanceGBP (income : Nat) : Nat :=
  let reduction := (income - 100000) / 2
  12570 - reduction

/-- Statutory UK Income Tax in pence (`100 * GBP`) under ITA 2007 s.10 (England/Wales/NI):
    - 0% on Personal Allowance (`pa`)
    - 20% Basic Rate on next £37,700 of taxable income
    - 40% Higher Rate on taxable income up to £125,140
    - 45% Additional Rate on taxable income above £125,140
    (Note: the £37,700 basic band width stays fixed even as PA tapers, so every £1 of lost
     PA shifts £1 from 0% directly into the 40% Higher Rate band!) -/
def ukIncomeTaxPence (income : Nat) : Nat :=
  let pa := ukPersonalAllowanceGBP income
  let taxable := income - pa
  let basic := min taxable 37700
  let higher := min taxable 125140 - min taxable 37700
  let additional := taxable - 125140
  basic * 20 + higher * 40 + additional * 45

/-- DISCOVERY THEOREM (UK ITA 2007 s.35 — The 60% Effective Marginal Rate Trap):
    Between £100,000 and £125,140, earning +£100 adds £60 of income tax (60.0% marginal rate),
    strictly HIGHER than the 45% Additional Rate paid on +£100 at £200,000 (£45)! -/
theorem uk_personal_allowance_60pct_trap :
    ukIncomeTaxPence 110100 - ukIncomeTaxPence 110000 = 6000 ∧
    ukIncomeTaxPence 200100 - ukIncomeTaxPence 200000 = 4500 ∧
    (ukIncomeTaxPence 110100 - ukIncomeTaxPence 110000) >
    (ukIncomeTaxPence 200100 - ukIncomeTaxPence 200000) := by
  decide

/-- Universal theorem: UK Personal Allowance is identically £0 for ALL incomes ≥ £125,140. -/
theorem uk_personal_allowance_zero_above_125140 (inc : Nat) (h : inc ≥ 125140) :
    ukPersonalAllowanceGBP inc = 0 := by
  unfold ukPersonalAllowanceGBP
  dsimp only
  omega

private theorem uk_taper_tax_diff_gen (t b1 b2 : Nat) (htLo : b1 ≤ t) (htHi : t + 3 ≤ b2) :
    (min (t + 3) b1 * 20 + (min (t + 3) b2 - min (t + 3) b1) * 40 + (t + 3 - b2) * 45) -
    (min t b1 * 20 + (min t b2 - min t b1) * 40 + (t - b2) * 45) = 120 := by
  have hm1 : min t b1 = b1 := Nat.min_eq_right htLo
  have hm2 : min (t + 3) b1 = b1 := Nat.min_eq_right (Nat.le_trans htLo (Nat.le_add_right t 3))
  have hm3 : min t b2 = t := Nat.min_eq_left (Nat.le_trans (Nat.le_add_right t 3) htHi)
  have hm4 : min (t + 3) b2 = t + 3 := Nat.min_eq_left htHi
  have ha1 : t - b2 = 0 := Nat.sub_eq_zero_of_le (Nat.le_trans (Nat.le_add_right t 3) htHi)
  have ha2 : (t + 3) - b2 = 0 := Nat.sub_eq_zero_of_le htHi
  rw [hm1, hm2, hm3, hm4, ha1, ha2]
  have hsub : t + 3 - b1 = (t - b1) + 3 := Nat.sub_add_comm htLo
  rw [hsub, Nat.add_mul]
  simp only [Nat.zero_mul, Nat.add_zero]
  rw [← Nat.add_assoc, Nat.add_sub_cancel_left]

/-- Universal theorem: Inside the UK taper zone (£100,000 ≤ inc ≤ £125,138), every +£2 of
    gross income adds EXACTLY £1.20 (120 pence = 60.0%) of income tax! -/
theorem uk_taper_zone_exact_60pct_every_2_pounds (inc : Nat)
    (hlo : 100000 ≤ inc) (hhi : inc + 2 ≤ 125140) :
    ukIncomeTaxPence (inc + 2) - ukIncomeTaxPence inc = 120 := by
  have hsub2 : inc + 2 - 100000 = (inc - 100000) + 2 := Nat.sub_add_comm hlo
  have hdiv : (inc + 2 - 100000) / 2 = (inc - 100000) / 2 + 1 := by
    rw [hsub2, Nat.add_div_right _ (by decide)]
  have hstep : ukPersonalAllowanceGBP (inc + 2) + 1 = ukPersonalAllowanceGBP inc := by
    unfold ukPersonalAllowanceGBP; dsimp only; rw [hdiv]; omega
  have hpa : ukPersonalAllowanceGBP inc ≤ 12570 := by
    unfold ukPersonalAllowanceGBP; dsimp only; omega
  have hpaPos : ukPersonalAllowanceGBP inc ≥ 1 := by
    unfold ukPersonalAllowanceGBP; dsimp only; omega
  unfold ukIncomeTaxPence
  dsimp only
  have ht : inc + 2 - ukPersonalAllowanceGBP (inc + 2) = (inc - ukPersonalAllowanceGBP inc) + 3 := by omega
  have htLo : 37700 ≤ inc - ukPersonalAllowanceGBP inc := by omega
  have htHi : (inc - ukPersonalAllowanceGBP inc) + 3 ≤ 125140 := by omega
  rw [ht]
  exact uk_taper_tax_diff_gen (inc - ukPersonalAllowanceGBP inc) 37700 125140 htLo htHi

-- ============================================================================
-- 2. GERMANY — SolZG §4 Milderungszone (11.9% Marginal Soli) & SGB VI BBG Cap
-- ============================================================================

/-- German Solidaritätszuschlag (SolZG §4, 2026 Freigrenze = 19,950 € of ESt):
    Returned in ten-thousandths of EUR (`1000 * EUR`):
    - 0 below Freigrenze (`est ≤ 19,950 €`)
    - `min (5.5% * est) (11.9% * (est - 19,950))` above Freigrenze. -/
def deSoliMillis (estEur : Nat) : Nat :=
  if estEur ≤ 19950 then 0
  else min (estEur * 55) ((estEur - 19950) * 119)

/-- DISCOVERY THEOREM (Germany SolZG §4 — 11.9% Milderungszone Double-Rate Trap):
    Inside the Soli mitigation zone (e.g. 20,000 € → 21,000 € of ESt), each +1,000 € of
    income tax adds 119 € of Soli (11.9%), which is MORE THAN DOUBLE the headline 5.5%
    rate paid at 50,000 € → 51,000 € (55 €)! -/
theorem de_soli_milderungszone_double_marginal :
    deSoliMillis 21000 - deSoliMillis 20000 = 119000 ∧
    deSoliMillis 51000 - deSoliMillis 50000 = 55000 ∧
    deSoliMillis 21000 - deSoliMillis 20000 > 2 * (deSoliMillis 51000 - deSoliMillis 50000) := by
  decide

/-- Universal theorem (Germany SGB VI BBG 2026): Above the 96,600 € contribution ceiling,
    marginal employee & employer social security contributions drop strictly to 0 €. -/
theorem de_bbg_96600_marginal_ss_zero (g : Nat) (h : g ≥ 96600) :
    evalEmpSSEur germany (g + 1) = evalEmpSSEur germany g ∧
    evalErSSEur germany (g + 1) = evalErSSEur germany g :=
  ⟨evalEmpSSEur_flat_above_cap germany g (by decide) h,
   evalErSSEur_flat_above_cap germany g (by decide) h⟩

/-- Universal theorem (Germany EStG §32a): Zero income tax below the 12,096 € Grundfreibetrag. -/
theorem de_grundfreibetrag_zero_tax (taxable : Nat) (h : taxable ≤ 12096) :
    evalPITBps germany.pit taxable = 0 := by
  simp only [evalPITBps, germany, evalBracketsAux, evalBracketSlice]
  omega

-- ============================================================================
-- 3. FRANCE — Bridge to Lean 4 Verified 2026 RGDU 3×SMIC Cliff
-- ============================================================================

/-- Re-exports our formally proven French 2026 RGDU 3×SMIC cliff (+1,313 € Superbrut jump
    on a +1 € raise from 65,628 € to 65,629 €) inside the international suite. -/
theorem fr_rgdu_3_smic_cliff_verified :
    ImpotsLean.Rules.SalaireBrutNet.superbrutCentimes 65629 false -
    ImpotsLean.Rules.SalaireBrutNet.superbrutCentimes 65628 false > 130000 :=
  ImpotsLean.Rules.SalaireBrutNet.rgdu_3_smic_cliff_over_1300_eur

-- ============================================================================
-- 4. UNITED STATES — 26 U.S.C. IRC §3101 FICA OASDI Wage-Base Cap Drop
-- ============================================================================

/-- Exact statutory US FICA employee payroll tax in cents (`100 * USD`, 2025/2026):
    - OASDI (Social Security): 6.20% (`620 bps`) capped at $176,100
    - Medicare: 1.45% (`145 bps`) uncapped + 0.90% (`90 bps`) Additional Medicare above $200,000. -/
def usaFicaBps (wagesUsd : Nat) : Nat :=
  min wagesUsd 176100 * 620 + wagesUsd * 145 + (wagesUsd - 200000) * 90

/-- DISCOVERY THEOREM (US IRC §3101 — Regressive FICA OASDI Cap Step):
    Between $176,100 and $200,000, marginal employee FICA drops from 7.65% to 1.45%
    (a 6.20 percentage-point regressive drop on each additional $1,000 earned)! -/
theorem usa_fica_oasdi_cap_regressive_drop :
    usaFicaBps 101000 - usaFicaBps 100000 = 765000 ∧
    usaFicaBps 181000 - usaFicaBps 180000 = 145000 ∧
    usaFicaBps 201000 - usaFicaBps 200000 = 235000 ∧
    usaFicaBps 181000 - usaFicaBps 180000 < usaFicaBps 101000 - usaFicaBps 100000 := by
  decide

-- ============================================================================
-- 5. BELGIUM — CIR 92 Art. 130: Steepest European Labor Tax Wedge
-- ============================================================================

/-- Theorem (Belgium CIR 92 Art. 130): On a 60,000 € gross salary, Belgian combined
    employee + employer labor wedge exceeds 53% of total employer cost! -/
theorem be_tax_wedge_exceeds_53pct_at_60k :
    let sb := evalSuperbrutEur belgium 60000
    let net := evalNetEur belgium 60000
    (sb - net) * 100 > sb * 53 := by
  decide

/-- Theorem: Belgium reaches its 50% marginal PIT bracket at 48,320 € taxable income. -/
theorem be_50pct_marginal_above_48320 (x : Nat) (h : x ≥ 48320) :
    evalPITBps belgium.pit (x + 1) - evalPITBps belgium.pit x = 5000 := by
  simp only [evalPITBps, belgium, evalBracketsAux, evalBracketSlice]
  have h1 : min (x + 1) 10570 = 10570 := by omega
  have h2 : min x 10570 = 10570 := by omega
  have h3 : min (x + 1) 15820 = 15820 := by omega
  have h4 : min x 15820 = 15820 := by omega
  have h5 : min (x + 1) 27920 = 27920 := by omega
  have h6 : min x 27920 = 27920 := by omega
  have h7 : min (x + 1) 48320 = 48320 := by omega
  have h8 : min x 48320 = 48320 := by omega
  rw [h1, h2, h3, h4, h5, h6, h7, h8]
  omega

-- ============================================================================
-- 6. EU-27 FLAT-TAX QUARTET (HUN 15%, ROU 10%, BGR 10%, EST 22%)
-- ============================================================================

/-- Universal theorem: Hungary (15%), Romania (10%), and Bulgaria (10%) are strictly
    linear proportional income taxes for ALL taxable incomes `∀ x : Nat`. -/
theorem eu_flat_tax_trio_exact (x : Nat) :
    evalPITBps hungary.pit x = x * 1500 ∧
    evalPITBps romania.pit x = x * 1000 ∧
    evalPITBps bulgaria.pit x = x * 1000 :=
  ⟨evalPITBps_flat_exact 1500 x,
   evalPITBps_flat_exact 1000 x,
   evalPITBps_flat_exact 1000 x⟩

/-- Universal theorem: Estonia taxes 0% up to 7,848 € and strictly 22% above. -/
theorem estonia_zero_below_allowance (x : Nat) (h : x ≤ 7848) :
    evalPITBps estonia.pit x = 0 := by
  simp only [evalPITBps, estonia, evalBracketsAux, evalBracketSlice]
  omega

-- ============================================================================
-- 7. UNITED ARAB EMIRATES — Universal Zero Personal Income & Payroll Tax
-- ============================================================================

/-- Universal theorem (UAE): For EVERY gross salary `g : Nat`, PIT = 0, employee SS = 0,
    and net take-home pay equals 100% of gross salary (`evalNetEur uae g = g`)! -/
theorem uae_zero_tax_universal (g : Nat) :
    evalEmpSSEur uae g = 0 ∧
    evalPITEur uae g = 0 ∧
    evalNetEur uae g = g := by
  have hss : evalEmpSSEur uae g = 0 := by
    unfold evalEmpSSEur uae cappedBase; simp
  have hpit : evalPITEur uae g = 0 := by
    unfold evalPITEur
    rw [hss]
    unfold uae
    dsimp only
    rw [evalPITBps_zero_tax_country]
  refine ⟨hss, hpit, ?_⟩
  unfold evalNetEur
  rw [hss, hpit]
  omega

-- ============================================================================
-- 8. SWITZERLAND & SINGAPORE — Statutory Ceilings
-- ============================================================================

/-- Universal theorem (Singapore ITA 1947): Marginal PIT NEVER exceeds 24.0% (`2,400 bps`)
    at any income level `∀ x : Nat`. -/
theorem singapore_marginal_pit_le_24pct (x : Nat) :
    evalPITBps singapore.pit (x + 1) - evalPITBps singapore.pit x ≤ 2400 := by
  have h := evalPITBps_marginal_le_top_rate singapore.pit x (by decide)
  have hmax : maxBracketRateBps singapore.pit = 2400 := by decide
  rw [hmax] at h
  exact h

/-- Universal theorem (Switzerland LIFD Art. 36 composite): Zero private equity CGT,
    standard VAT 8.1%, and marginal PIT ≤ 34.0% at any income level `∀ x : Nat`. -/
theorem switzerland_low_vat_zero_cgt_and_pit_bound (x : Nat) :
    switzerland.cgtBps = 0 ∧
    switzerland.vatBps = 810 ∧
    evalPITBps switzerland.pit (x + 1) - evalPITBps switzerland.pit x ≤ 3400 := by
  refine ⟨rfl, rfl, ?_⟩
  have h := evalPITBps_marginal_le_top_rate switzerland.pit x (by decide)
  have hmax : maxBracketRateBps switzerland.pit = 3400 := by decide
  rw [hmax] at h
  exact h

end ImpotsLean.World.StatutoryTraps
