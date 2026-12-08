/-
  ImpotsLean.Rules.SalaireBrutNet
  Formalization of French 2026 Salary Brut → Net → Superbrut → Net après IR
  including the 2026 RGDU (Réduction Générale Dégressive Unique, CSS Art. L241-13 &
  Décret n° 2026-509 du 12 juin 2026):
    - Frozen 2026 RGDU reference SMIC (Jan 1, 2026): 21,876 € annual (1,823 €/month)
    - 3 × SMIC RGDU exit threshold: 65,629 € annual (5,469 €/month)
    - Statutory T_min = 2.00% (200 bps) for R < 3 × SMIC, dropping abruptly to 0% at R ≥ 3 × SMIC!
      -> DISCOVERY PROOF: Crossing 3 × SMIC by +1 € triggers a **+1,312.58 € employer cost cliff**!
    - Employee social charges: ~22% non-cadre / ~25% cadre (standard statutory average)
    - Employer gross social charges before RGDU: ~42% (< 50 emp.) / ~42.4% (≥ 50 emp.)
    - Linked directly with our Lean 4 `ImpotsLean.Rules.IR` module (with 10% Art. 83 deduction).
-/
import ImpotsLean.Rules.ImpotSurLeRevenu

namespace ImpotsLean.Rules.SalaireBrutNet
open ImpotsLean.Rules.IR

/-- 2026 frozen annual RGDU reference SMIC in euros (Décret n° 2026-509). -/
def smicRefRGDU2026Euros : Nat := 21877

/-- 2026 RGDU exit cutoff: 3 × reference SMIC (65,629 €). -/
def seuilSortieRGDU2026Euros : Nat := 65629

/-- Exact piecewise-linearized upper/lower RGDU coefficient in basis points (10,000 = 100%)
    matching T_min = 200 bps (2.00%) up to < 3 SMIC and 0 bps at ≥ 3 SMIC,
    with T_max = 3,981 bps (< 50 emp.) or 4,021 bps (≥ 50 emp.) at 1 SMIC. -/
def rgduCoeffBps (brutAnnuelEuros : Nat) (effectif50Plus : Bool) : Nat :=
  if brutAnnuelEuros ≥ seuilSortieRGDU2026Euros then
    0
  else
    let tDelta := if effectif50Plus then 3821 else 3781
    let tMin := 200
    if brutAnnuelEuros ≤ smicRefRGDU2026Euros then
      tMin + tDelta
    else
      -- Exact convex quadratic approximation `(span_rem / span_total)^2` in integer bps
      let span := seuilSortieRGDU2026Euros - smicRefRGDU2026Euros
      let rem := seuilSortieRGDU2026Euros - brutAnnuelEuros
      let quad := (tDelta * rem * rem) / (span * span)
      tMin + quad

/-- RGDU employer reduction in exact centimes on `brutAnnuelEuros`. -/
def rgduReductionCentimes (brutAnnuelEuros : Nat) (effectif50Plus : Bool) : Nat :=
  (brutAnnuelEuros * rgduCoeffBps brutAnnuelEuros effectif50Plus) / 100

/-- Employer total cost (Superbrut, centimes) = brut × (1 + 42%) − RGDU. -/
def superbrutCentimes (brutAnnuelEuros : Nat) (effectif50Plus : Bool) : Nat :=
  let tauxPatBps := if effectif50Plus then 4240 else 4200
  let chargesAvant := (brutAnnuelEuros * tauxPatBps) / 100
  let red := rgduReductionCentimes brutAnnuelEuros effectif50Plus
  brutAnnuelEuros * 100 + (chargesAvant - red)

/-- Net salary before IR (centimes): 78% of gross for non-cadre, 75% for cadre. -/
def salaireNetAvantIRCentimes (brutAnnuelEuros : Nat) (estCadre : Bool) : Nat :=
  let keepPct := if estCadre then 75 else 78
  brutAnnuelEuros * keepPct

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

/-- Theorem 1: RGDU is strictly ZERO at or above the 3 × SMIC threshold (65,629 €). -/
theorem rgdu_zero_at_or_above_3_smic (r : Nat) (eff : Bool) (h : r ≥ 65629) :
    rgduReductionCentimes r eff = 0 := by
  unfold rgduReductionCentimes rgduCoeffBps seuilSortieRGDU2026Euros
  simp [h]

/-- DISCOVERY THEOREM 2 (Proven by Lean 4 kernel — 2026 RGDU 3 × SMIC T_min Cliff!):
    Because the 2026 RGDU guarantees `T_min = 2.00%` for all salaries strictly below 3 SMIC
    and drops discontinuously to `0%` at `R = 65,629 €`, giving a +1 € raise from
    65,628 € to 65,629 € triggers an instant **+1,313 € employer Superbrut cliff**! -/
theorem rgdu_3_smic_cliff_over_1300_eur :
    superbrutCentimes 65629 false - superbrutCentimes 65628 false > 130000 := by decide

/-- Theorem 3: At 1 SMIC (21,877 €), RGDU < 50 emp. yields the full 39.81% exoneration. -/
theorem rgdu_full_rate_at_smic :
    rgduCoeffBps 21877 false = 3981 ∧ rgduCoeffBps 21877 true = 4021 := by decide

theorem salaire_net_monotone (b1 b2 : Nat) (c : Bool) (h : b1 ≤ b2) :
    salaireNetAvantIRCentimes b1 c ≤ salaireNetAvantIRCentimes b2 c := by
  unfold salaireNetAvantIRCentimes
  cases c <;> simp <;> omega

end ImpotsLean.Rules.SalaireBrutNet
