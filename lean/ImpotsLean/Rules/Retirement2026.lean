/-
  ImpotsLean.Rules.Retirement2026
  Formal Lean 4 verification of 2026 French retirement pensions & the CSG Retraités
  4-tier cliff (CSS Art. L136-8 III, L351-1, PASS 2026 = €48,060, 172 trimestres).
-/
import ImpotsLean.Core

namespace ImpotsLean.Rules.Retirement2026

/-- 2026 Plafond Annuel de la Sécurité Sociale (PASS) in euros. -/
def pass2026Eur : Nat := 48060

/-- Required quarters for full rate (taux plein) for generations 1965+. -/
def fullRateQuarters : Nat := 172

/-- 2026 CSG + CRDS + CASA combined social levy rate in basis points (10000 = 100%)
    on French retirement pensions for a single retiree (1 part, metropolitan France, CSS L136-8 III):
    - RFR ≤ 12,817 € : 0.0% (exonéré)
    - RFR ≤ 16,755 € : 3.8% CSG + 0.5% CRDS = 4.3% (430 bps)
    - RFR ≤ 26,002 € : 6.6% CSG + 0.5% CRDS + 0.3% CASA = 7.4% (740 bps)
    - RFR > 26,002 € : 8.3% CSG + 0.5% CRDS + 0.3% CASA = 9.1% (910 bps) -/
def csgRetraiteRateBpsSingle (rfrEur : Nat) : Nat :=
  if rfrEur ≤ 12817 then 0
  else if rfrEur ≤ 16755 then 430
  else if rfrEur ≤ 26002 then 740
  else 910

/-- Annual social levies (CSG + CRDS + CASA) in whole euros on gross annual pension. -/
def csgRetraiteLevySingle (grossPensionEur rfrEur : Nat) : Nat :=
  grossPensionEur * csgRetraiteRateBpsSingle rfrEur / 10000

/-- CNAV basic pension rate in ten-thousandths (5000 = 50.00% full rate; -62.5 bps per missing quarter,
    represented cleanly in thousandths of a percent: 50000 = 50.000%, -625 per missing quarter, max 20). -/
def cnavRatePer100k (missingQuarters : Nat) : Nat :=
  let m := min missingQuarters 20
  50000 - m * 625

/-- CNAV annual basic pension in euros (capped SAM at PASS 2026 = €48,060, prorated by validated/172,
    plus +1.25% surcote per extra quarter beyond 172 after legal age 64). -/
def cnavAnnualPension (samEur validatedQuarters missingQuarters extraSurcoteQuarters : Nat) : Nat :=
  let cappedSam := min samEur pass2026Eur
  let rate100k := cnavRatePer100k missingQuarters
  let qCapped := min validatedQuarters fullRateQuarters
  let base := cappedSam * rate100k / 100000 * qCapped / fullRateQuarters
  let surcoteBps := extraSurcoteQuarters * 125 -- 1.25% = 125 bps per extra quarter
  base + base * surcoteBps / 10000

-- ============================================================================
-- Kernel-Verified Retirement & CSG Cliff Theorems (0 sorry)
-- ============================================================================

/-- Theorem 1: CSG Cliff #1 (Exempt → 4.3%): +1 € of RFR (12,817 € → 12,818 €) triggers an instant
    +€774/yr social levy jump on an €18,000 pension (77,400% marginal rate on that 1 euro!). -/
theorem csg_retraite_cliff_1_exact_774 :
    csgRetraiteLevySingle 18000 12817 = 0 ∧
    csgRetraiteLevySingle 18000 12818 = 774 ∧
    csgRetraiteLevySingle 18000 12818 - csgRetraiteLevySingle 18000 12817 = 774 := by
  decide

/-- Theorem 2: CSG Cliff #2 (4.3% → 7.4%): +1 € of RFR (16,755 € → 16,756 €) triggers an instant
    +€620/yr jump on a €20,000 pension. -/
theorem csg_retraite_cliff_2_exact_620 :
    csgRetraiteLevySingle 20000 16755 = 860 ∧
    csgRetraiteLevySingle 20000 16756 = 1480 ∧
    csgRetraiteLevySingle 20000 16756 - csgRetraiteLevySingle 20000 16755 = 620 := by
  decide

/-- Theorem 3: CSG Cliff #3 (7.4% → 9.1%): +1 € of RFR (26,002 € → 26,003 €) triggers an instant
    +€510/yr jump on a €30,000 pension. -/
theorem csg_retraite_cliff_3_exact_510 :
    csgRetraiteLevySingle 30000 26002 = 2220 ∧
    csgRetraiteLevySingle 30000 26003 = 2730 ∧
    csgRetraiteLevySingle 30000 26003 - csgRetraiteLevySingle 30000 26002 = 510 := by
  decide

/-- Theorem 4: CSG levy rate is non-decreasing across all RFR levels (∀ r1 ≤ r2). -/
theorem csg_retraite_rate_monotone (r1 r2 : Nat) (h : r1 ≤ r2) :
    csgRetraiteRateBpsSingle r1 ≤ csgRetraiteRateBpsSingle r2 := by
  unfold csgRetraiteRateBpsSingle
  by_cases h1 : r1 ≤ 12817 <;> by_cases h2 : r1 ≤ 16755 <;> by_cases h3 : r1 ≤ 26002 <;>
  by_cases g1 : r2 ≤ 12817 <;> by_cases g2 : r2 ≤ 16755 <;> by_cases g3 : r2 ≤ 26002 <;>
  simp only [h1, h2, h3, g1, g2, g3, ↓reduceIte] <;> omega

/-- Theorem 5: 2026 CNAV basic pension hard ceiling at full rate (172 quarters, SAM ≥ PASS) is €24,030/yr. -/
theorem cnav_max_basic_pension_2026_exact :
    cnavAnnualPension 60000 172 0 0 = 24030 ∧
    cnavAnnualPension 48060 172 0 0 = 24030 := by
  decide

/-- Theorem 6: CNAV décote is floored at 37.500% (max 20 missing quarters = -12.500 pts). -/
theorem cnav_decote_floor_37_5pct (m : Nat) :
    cnavRatePer100k m ≥ 37500 := by
  dsimp only [cnavRatePer100k]
  have hle : min m 20 ≤ 20 := Nat.min_le_right m 20
  omega

/-- Theorem 7: Working 1 full extra year past age 64 with full quarters (4 surcote quarters)
    boosts CNAV pension by exactly +5.0% (+€1,201/yr at PASS ceiling). -/
theorem cnav_surcote_one_year_exact_5pct :
    cnavAnnualPension 48060 172 0 4 = 25231 ∧
    cnavAnnualPension 48060 172 0 4 - cnavAnnualPension 48060 172 0 0 = 1201 := by
  decide

end ImpotsLean.Rules.Retirement2026
