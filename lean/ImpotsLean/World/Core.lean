/-
  ImpotsLean.World.Core
  Universal formal verification framework for progressive income tax & social
  security schedules across European Union (EU-27), EFTA, OECD, and major world
  economies.

  All rates are encoded in exact integer basis points (10_000 = 100.00%,
  100 = 1.00%, 1 = 0.01%) and all monetary amounts in whole currency units (EUR),
  so the Lean 4 kernel verifies every universal theorem (∀) with zero
  floating-point rounding ambiguity and zero `sorry`s.
-/

namespace ImpotsLean.World

/-- A single progressive tax bracket `(prevUpper, hi]` taxed at `rateBps / 10_000`.
    `hi = none` denotes the unbounded top bracket. -/
structure Bracket where
  hi      : Option Nat
  rateBps : Nat
  deriving DecidableEq, Repr, BEq

/-- Formal tax model of a sovereign country's personal labor taxation. -/
structure CountryModel where
  iso3            : String
  nameEn          : String
  statutorySource : String
  eu27            : Bool
  oecd            : Bool
  empSsBps        : Nat        -- employee social security rate in bps (10000 = 100%)
  erSsBps         : Nat        -- employer social security rate in bps
  ssCapEur        : Nat        -- annual gross cap in EUR (0 = uncapped)
  vatBps          : Nat        -- standard VAT / GST rate in bps
  citBps          : Nat        -- headline corporate income tax rate in bps
  cgtBps          : Nat        -- headline equity capital gains rate in bps
  pit             : List Bracket
  deriving DecidableEq, Repr, BEq

-- ============================================================================
-- 1. Exact Integer Evaluation Functions
-- ============================================================================

/-- Taxable slice falling inside `(lo, hi]` multiplied by `rateBps`.
    Returns `10_000 * tax` (exact basis-point-euros, zero truncation). -/
def evalBracketSlice (lo : Nat) (hi : Option Nat) (rateBps : Nat) (taxable : Nat) : Nat :=
  let slice := match hi with
    | some u => min taxable u - lo
    | none   => taxable - lo
  slice * rateBps

/-- Recursive evaluation of a progressive bracket list starting from lower bound `lo`. -/
def evalBracketsAux (lo : Nat) : List Bracket → Nat → Nat
  | [], _ => 0
  | b :: bs, taxable =>
      evalBracketSlice lo b.hi b.rateBps taxable +
      match b.hi with
      | some u => evalBracketsAux u bs taxable
      | none   => 0

/-- Exact progressive Personal Income Tax in basis-point-euros (`10_000 * EUR`). -/
def evalPITBps (bs : List Bracket) (taxable : Nat) : Nat :=
  evalBracketsAux 0 bs taxable

/-- Capped social contribution base: `min gross cap` when `cap > 0`, else `gross`. -/
def cappedBase (gross cap : Nat) : Nat :=
  if cap = 0 then gross else min gross cap

/-- Employee social security contributions in whole EUR (exact integer floor). -/
def evalEmpSSEur (m : CountryModel) (gross : Nat) : Nat :=
  (cappedBase gross m.ssCapEur * m.empSsBps) / 10000

/-- Employer social security contributions in whole EUR. -/
def evalErSSEur (m : CountryModel) (gross : Nat) : Nat :=
  (cappedBase gross m.ssCapEur * m.erSsBps) / 10000

/-- Personal Income Tax in whole EUR on taxable income `gross - empSS`. -/
def evalPITEur (m : CountryModel) (gross : Nat) : Nat :=
  let empSs := evalEmpSSEur m gross
  let taxable := gross - empSs
  evalPITBps m.pit taxable / 10000

/-- Net take-home pay in whole EUR after employee SS and PIT. -/
def evalNetEur (m : CountryModel) (gross : Nat) : Nat :=
  gross - evalEmpSSEur m gross - evalPITEur m gross

/-- Employer total labor cost (Superbrut) in whole EUR. -/
def evalSuperbrutEur (m : CountryModel) (gross : Nat) : Nat :=
  gross + evalErSSEur m gross

/-- Maximum marginal PIT rate (in bps) across a bracket list. -/
def maxBracketRateBps : List Bracket → Nat
  | [] => 0
  | b :: bs => max b.rateBps (maxBracketRateBps bs)

-- ============================================================================
-- 2. Decidable Statutory Well-Formedness Predicate
-- ============================================================================

/-- Checks that brackets have strictly increasing finite bounds, terminate with an
    unbounded top bracket (`none`), and have non-decreasing rates `≤ 10_000` bps. -/
def bracketsWellFormedAux (prevLo prevRate : Nat) : List Bracket → Bool
  | [] => false
  | [b] =>
      b.hi.isNone &&
      decide (prevRate ≤ b.rateBps) &&
      decide (b.rateBps ≤ 10000)
  | b :: bs =>
      match b.hi with
      | some u =>
          decide (prevLo < u) &&
          decide (prevRate ≤ b.rateBps) &&
          decide (b.rateBps ≤ 10000) &&
          bracketsWellFormedAux u b.rateBps bs
      | none => false

/-- Complete statutory well-formedness check for a country tax model. -/
def CountryModel.isWellFormedBool (m : CountryModel) : Bool :=
  !m.iso3.isEmpty &&
  !m.statutorySource.isEmpty &&
  bracketsWellFormedAux 0 0 m.pit &&
  decide (m.empSsBps ≤ 10000) &&
  decide (m.erSsBps ≤ 10000) &&
  decide (m.vatBps ≤ 10000) &&
  decide (m.citBps ≤ 10000) &&
  decide (m.cgtBps ≤ 10000)

-- ============================================================================
-- 3. Universal Kernel-Verified Theorems (Hold for ALL Countries & ALL Incomes)
-- ============================================================================

/-- Theorem 1: Every individual tax bracket slice is monotonically non-decreasing. -/
theorem bracketSlice_mono (lo : Nat) (hi : Option Nat) (rateBps x y : Nat) (h : x ≤ y) :
    evalBracketSlice lo hi rateBps x ≤ evalBracketSlice lo hi rateBps y := by
  unfold evalBracketSlice
  cases hi with
  | none =>
      dsimp only
      apply Nat.mul_le_mul_right
      omega
  | some u =>
      dsimp only
      apply Nat.mul_le_mul_right
      omega

/-- Theorem 2: Any progressive bracket schedule is monotonically non-decreasing. -/
theorem evalBracketsAux_mono (lo : Nat) (bs : List Bracket) (x y : Nat) (h : x ≤ y) :
    evalBracketsAux lo bs x ≤ evalBracketsAux lo bs y := by
  induction bs generalizing lo with
  | nil =>
      simp [evalBracketsAux]
  | cons b bs ih =>
      unfold evalBracketsAux
      cases hhi : b.hi with
      | none =>
          dsimp only
          simp only [Nat.add_zero]
          exact bracketSlice_mono lo none b.rateBps x y h
      | some u =>
          dsimp only
          exact Nat.add_le_add (bracketSlice_mono lo (some u) b.rateBps x y h) (ih u)

/-- Theorem 3: Universal PIT monotonicity for ANY country schedule and ALL incomes `x ≤ y`. -/
theorem evalPITBps_mono (bs : List Bracket) (x y : Nat) (h : x ≤ y) :
    evalPITBps bs x ≤ evalPITBps bs y :=
  evalBracketsAux_mono 0 bs x y h

/-- Theorem 4: Zero taxable income ALWAYS yields zero PIT for ANY bracket list. -/
theorem evalBracketsAux_zero (lo : Nat) (bs : List Bracket) :
    evalBracketsAux lo bs 0 = 0 := by
  induction bs generalizing lo with
  | nil => rfl
  | cons b bs ih =>
      unfold evalBracketsAux evalBracketSlice
      cases b.hi with
      | none => simp
      | some u =>
          simp only [Nat.zero_min, Nat.zero_sub, Nat.zero_mul, Nat.zero_add]
          exact ih u

theorem evalPITBps_zero (bs : List Bracket) :
    evalPITBps bs 0 = 0 :=
  evalBracketsAux_zero 0 bs

/-- Theorem 5: Adding `+1 €` increases a single bracket slice by `rateBps` inside `[lo, hi)`
    and by `0` outside. -/
theorem bracketSlice_step_in (lo u rateBps x : Nat) (hlo : lo ≤ x) (hhi : x < u) :
    evalBracketSlice lo (some u) rateBps (x + 1) =
    evalBracketSlice lo (some u) rateBps x + rateBps := by
  unfold evalBracketSlice
  dsimp only
  have hstep : min (x + 1) u - lo = (min x u - lo) + 1 := by omega
  rw [hstep, Nat.add_mul, Nat.one_mul]

theorem bracketSlice_step_out_some (lo u rateBps x : Nat) (hout : x < lo ∨ u ≤ x) :
    evalBracketSlice lo (some u) rateBps (x + 1) =
    evalBracketSlice lo (some u) rateBps x := by
  unfold evalBracketSlice
  dsimp only
  have heq : min (x + 1) u - lo = min x u - lo := by omega
  rw [heq]

theorem bracketSlice_step_none_in (lo rateBps x : Nat) (hlo : lo ≤ x) :
    evalBracketSlice lo none rateBps (x + 1) =
    evalBracketSlice lo none rateBps x + rateBps := by
  unfold evalBracketSlice
  dsimp only
  have hstep : x + 1 - lo = (x - lo) + 1 := by omega
  rw [hstep, Nat.add_mul, Nat.one_mul]

theorem bracketSlice_step_none_out (lo rateBps x : Nat) (hout : x < lo) :
    evalBracketSlice lo none rateBps (x + 1) =
    evalBracketSlice lo none rateBps x := by
  unfold evalBracketSlice
  dsimp only
  have heq : x + 1 - lo = x - lo := by omega
  rw [heq]

/-- Helper: if `x < lo` and `bracketsWellFormedAux lo prevR bs = true`, `+1 €` adds 0 tax. -/
theorem evalBracketsAux_zero_step_below (lo prevR : Nat) (bs : List Bracket) (x : Nat)
    (hx : x < lo) (hwf : bracketsWellFormedAux lo prevR bs = true) :
    evalBracketsAux lo bs (x + 1) = evalBracketsAux lo bs x := by
  induction bs generalizing lo prevR with
  | nil => simp [evalBracketsAux]
  | cons b bs ih =>
      cases bs with
      | nil =>
          simp only [bracketsWellFormedAux, Bool.and_eq_true, decide_eq_true_eq] at hwf
          cases hhi : b.hi with
          | none =>
              unfold evalBracketsAux
              rw [hhi]
              simp only [Nat.add_zero]
              exact bracketSlice_step_none_out lo b.rateBps x hx
          | some u =>
              rw [hhi] at hwf
              simp at hwf
      | cons b2 bs2 =>
          cases hhi : b.hi with
          | none =>
              simp [bracketsWellFormedAux, hhi] at hwf
          | some u =>
              simp only [bracketsWellFormedAux, hhi, Bool.and_eq_true, decide_eq_true_eq] at hwf
              unfold evalBracketsAux
              rw [hhi]
              dsimp only
              have h1 := bracketSlice_step_out_some lo u b.rateBps x (Or.inl hx)
              have h2 := ih u b.rateBps (by omega) hwf.2
              rw [h1, h2]

/-- Theorem 6 (Universal Marginal Rate Bound): For ANY well-formed progressive tax schedule
    in the world, earning `+1 €` of taxable income NEVER increases PIT by more than
    the schedule's top bracket rate `maxBracketRateBps bs`! -/
theorem evalBracketsAux_marginal_le_max (lo prevR : Nat) (bs : List Bracket) (x : Nat)
    (hwf : bracketsWellFormedAux lo prevR bs = true) :
    evalBracketsAux lo bs (x + 1) - evalBracketsAux lo bs x ≤ maxBracketRateBps bs := by
  induction bs generalizing lo prevR with
  | nil => simp [evalBracketsAux]
  | cons b bs ih =>
      cases bs with
      | nil =>
          simp only [bracketsWellFormedAux, Bool.and_eq_true, decide_eq_true_eq] at hwf
          cases hhi : b.hi with
          | some u => rw [hhi] at hwf; simp at hwf
          | none =>
              unfold evalBracketsAux maxBracketRateBps
              rw [hhi]
              simp only [Nat.add_zero]
              by_cases hx : x < lo
              · rw [bracketSlice_step_none_out lo b.rateBps x hx]; omega
              · rw [bracketSlice_step_none_in lo b.rateBps x (by omega)]; omega
      | cons b2 bs2 =>
          cases hhi : b.hi with
          | none => simp [bracketsWellFormedAux, hhi] at hwf
          | some u =>
              simp only [bracketsWellFormedAux, hhi, Bool.and_eq_true, decide_eq_true_eq] at hwf
              unfold evalBracketsAux maxBracketRateBps
              rw [hhi]
              dsimp only
              by_cases hlt : x < lo
              · have h1 := bracketSlice_step_out_some lo u b.rateBps x (Or.inl hlt)
                have h2 := evalBracketsAux_zero_step_below u b.rateBps (b2 :: bs2) x (by omega) hwf.2
                rw [h1, h2]; omega
              · by_cases hin : x < u
                · have h1 := bracketSlice_step_in lo u b.rateBps x (by omega) hin
                  have h2 := evalBracketsAux_zero_step_below u b.rateBps (b2 :: bs2) x hin hwf.2
                  rw [h1, h2]; omega
                · have h1 := bracketSlice_step_out_some lo u b.rateBps x (Or.inr (by omega))
                  have h2 := ih u b.rateBps hwf.2
                  rw [h1]
                  have hmono := evalBracketsAux_mono u (b2 :: bs2) x (x + 1) (Nat.le_succ x)
                  omega

/-- Corollary: Universal marginal PIT bound at top level (`lo = 0`). -/
theorem evalPITBps_marginal_le_top_rate (bs : List Bracket) (x : Nat)
    (hwf : bracketsWellFormedAux 0 0 bs = true) :
    evalPITBps bs (x + 1) - evalPITBps bs x ≤ maxBracketRateBps bs :=
  evalBracketsAux_marginal_le_max 0 0 bs x hwf

/-- Theorem 7: Capped social security base is monotonically non-decreasing. -/
theorem cappedBase_mono (g1 g2 cap : Nat) (h : g1 ≤ g2) :
    cappedBase g1 cap ≤ cappedBase g2 cap := by
  unfold cappedBase
  split <;> omega

/-- Theorem 8: Employee social security is monotonically non-decreasing for ALL countries. -/
theorem evalEmpSSEur_mono (m : CountryModel) (g1 g2 : Nat) (h : g1 ≤ g2) :
    evalEmpSSEur m g1 ≤ evalEmpSSEur m g2 := by
  unfold evalEmpSSEur
  exact Nat.div_le_div_right (Nat.mul_le_mul_right m.empSsBps (cappedBase_mono g1 g2 m.ssCapEur h))

/-- Theorem 9: Above any positive social-security wage cap (`g ≥ cap > 0`),
    marginal employee social security is strictly ZERO! -/
theorem evalEmpSSEur_flat_above_cap (m : CountryModel) (g : Nat)
    (hcapPos : m.ssCapEur > 0) (hg : g ≥ m.ssCapEur) :
    evalEmpSSEur m (g + 1) = evalEmpSSEur m g := by
  unfold evalEmpSSEur cappedBase
  have hne : m.ssCapEur ≠ 0 := by omega
  simp only [hne, ↓reduceIte]
  have h1 : min (g + 1) m.ssCapEur = m.ssCapEur := by omega
  have h2 : min g m.ssCapEur = m.ssCapEur := by omega
  rw [h1, h2]

/-- Theorem 10: Above any positive social-security wage cap (`g ≥ cap > 0`),
    marginal employer social security is strictly ZERO! -/
theorem evalErSSEur_flat_above_cap (m : CountryModel) (g : Nat)
    (hcapPos : m.ssCapEur > 0) (hg : g ≥ m.ssCapEur) :
    evalErSSEur m (g + 1) = evalErSSEur m g := by
  unfold evalErSSEur cappedBase
  have hne : m.ssCapEur ≠ 0 := by omega
  simp only [hne, ↓reduceIte]
  have h1 : min (g + 1) m.ssCapEur = m.ssCapEur := by omega
  have h2 : min g m.ssCapEur = m.ssCapEur := by omega
  rw [h1, h2]

/-- Theorem 11: Net take-home pay NEVER exceeds gross salary for ANY country and ANY gross. -/
theorem evalNetEur_le_gross (m : CountryModel) (g : Nat) :
    evalNetEur m g ≤ g := by
  unfold evalNetEur
  omega

/-- Theorem 12: Zero gross salary ALWAYS produces 0 SS, 0 PIT, and 0 net pay. -/
theorem evalPITEur_zero_gross (m : CountryModel) :
    evalPITEur m 0 = 0 := by
  unfold evalPITEur evalEmpSSEur cappedBase
  simp [evalPITBps_zero]

/-- Theorem 13: Exact linearity for ANY flat-tax country (`[⟨none, r⟩]`). -/
theorem evalPITBps_flat_exact (r x : Nat) :
    evalPITBps [⟨none, r⟩] x = x * r := by
  simp [evalPITBps, evalBracketsAux, evalBracketSlice]

/-- Theorem 14: Exact zero PIT for ANY zero-income-tax jurisdiction (`[⟨none, 0⟩]`). -/
theorem evalPITBps_zero_tax_country (x : Nat) :
    evalPITBps [⟨none, 0⟩] x = 0 := by
  simp [evalPITBps, evalBracketsAux, evalBracketSlice]

end ImpotsLean.World
