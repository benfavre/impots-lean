/-
  ImpotsLean.Rules.DroitsSuccession
  Formalization of French Inheritance & Gift Tax (Droits de mutation à titre gratuit — DMTG)
  directly from live 2026 CGI statutory text:
    - CGI Art. 777 (LEGIARTI000030061736, in force since 2014-12-30):
        * Tableau I   — Ligne directe: 5%, 10%, 15%, 20%, 30%, 40%, 45%
          (thresholds: 8,072 €, 12,109 €, 15,932 €, 552,324 €, 902,838 €, 1,805,677 €).
        * Tableau II  — Entre époux et partenaires PACS (donations):
          5%, 10%, 15%, 20%, 30%, 40%, 45%
          (thresholds: 8,072 €, 15,932 €, 31,865 €, 552,324 €, 902,838 €, 1,805,677 €).
        * Tableau III — Ligne collatérale et non-parents:
            - Frères et sœurs: 35% up to 24,430 €, 45% above
            - Parents jusqu'au 4e degré inclus (neveux/nièces, oncles/tantes, cousins): 55%
            - Parents au-delà du 4e degré et non-parents: 60%.
    - CGI Art. 779 (LEGIARTI000026292566, in force since 2013-01-01):
        * I  : 100,000 € direct-line allowance (ascendants & children)
        * II : 159,325 € cumulative disability allowance
        * IV : 15,932 € sibling allowance (when Art. 796-0 ter exemption does not apply)
        * V  : 7,967 € nephew / niece allowance.
    - CGI Art. 788 IV (LEGIARTI000042194220, in force since 2020-08-01):
        * 1,594 € default succession allowance (absent other personal allowance).
    - CGI Art. 796-0 bis (LEGIARTI000006305480, in force since 2007-08-22):
        * Total succession exemption for surviving spouse and PACS partner.

  All monetary outputs are computed in exact centimes (1/100 €) with ZERO division
  and ZERO rounding error (since every statutory rate is a whole percentage).
-/

namespace ImpotsLean.Rules.DroitsSuccession

-- ============================================================================
-- 1. Relationship Categories & Statutory Allowances (CGI Art. 779, 788 IV, 796-0 bis)
-- ============================================================================

/-- Statutory heir relationship categories in French inheritance tax. -/
inductive LienParente where
  | conjointPacs        -- Surviving spouse or PACS partner (Art. 796-0 bis: total exemption)
  | ligneDirecte        -- Children / ascendants (Art. 779 I: 100,000 €, Art. 777 Tableau I)
  | frereSoeur          -- Siblings (Art. 779 IV: 15,932 €, Art. 777 Tableau III: 35%/45%)
  | neveuNiece          -- Nephews / nieces (Art. 779 V: 7,967 €, Art. 777 Tableau III: 55%)
  | parent4eDegreAutre  -- Other relatives up to 4th degree (Art. 788 IV: 1,594 €, 55%)
  | nonParent           -- Relatives beyond 4th degree & unrelated (Art. 788 IV: 1,594 €, 60%)
  deriving DecidableEq, Repr

/-- Exact statutory personal allowance in euros for succession (CGI Art. 779 & 788 IV). -/
def abattementSuccessionEuros : LienParente → Nat
  | .conjointPacs       => 0       -- Exempt outright under Art. 796-0 bis
  | .ligneDirecte       => 100000  -- Art. 779 I
  | .frereSoeur         => 15932   -- Art. 779 IV
  | .neveuNiece         => 7967    -- Art. 779 V
  | .parent4eDegreAutre => 1594    -- Art. 788 IV
  | .nonParent          => 1594    -- Art. 788 IV

/-- CGI Art. 779 II additional cumulative allowance for a disabled heir (159,325 €). -/
def abattementHandicapEuros : Nat := 159325

-- ============================================================================
-- 2. Progressive Tax Schedules (CGI Art. 777 Tableaux I, II, III — Exact Centimes)
-- ============================================================================

/--
  CGI Art. 777 Tableau I (Ligne directe) on taxable share `x` (euros, after allowance),
  returned in exact centimes (`100 = 1 €`, zero division!):
    - `0 .. 8,072`          : 5%
    - `8,072 .. 12,109`     : 10%
    - `12,109 .. 15,932`    : 15%
    - `15,932 .. 552,324`   : 20%
    - `552,324 .. 902,838`  : 30%
    - `902,838 .. 1,805,677`: 40%
    - `> 1,805,677`         : 45%
-/
def baremeLigneDirecteCentimes (x : Nat) : Nat :=
  let t1 := min x 8072 * 5
  let t2 := (min x 12109 - 8072) * 10
  let t3 := (min x 15932 - 12109) * 15
  let t4 := (min x 552324 - 15932) * 20
  let t5 := (min x 902838 - 552324) * 30
  let t6 := (min x 1805677 - 902838) * 40
  let t7 := (x - 1805677) * 45
  t1 + t2 + t3 + t4 + t5 + t6 + t7

/--
  CGI Art. 777 Tableau II (Donations entre époux / partenaires PACS) on taxable share `x`,
  returned in exact centimes:
    - `0 .. 8,072`          : 5%
    - `8,072 .. 15,932`     : 10%
    - `15,932 .. 31,865`    : 15%
    - `31,865 .. 552,324`   : 20%
    - `552,324 .. 902,838`  : 30%
    - `902,838 .. 1,805,677`: 40%
    - `> 1,805,677`         : 45%
-/
def baremeDonationConjointCentimes (x : Nat) : Nat :=
  let t1 := min x 8072 * 5
  let t2 := (min x 15932 - 8072) * 10
  let t3 := (min x 31865 - 15932) * 15
  let t4 := (min x 552324 - 31865) * 20
  let t5 := (min x 902838 - 552324) * 30
  let t6 := (min x 1805677 - 902838) * 40
  let t7 := (x - 1805677) * 45
  t1 + t2 + t3 + t4 + t5 + t6 + t7

/--
  CGI Art. 777 Tableau III (Frères et sœurs) on taxable share `x` (euros, after 15,932 € allowance),
  returned in exact centimes:
    - `0 .. 24,430` : 35%
    - `> 24,430`    : 45%
-/
def baremeFrereSoeurCentimes (x : Nat) : Nat :=
  min x 24430 * 35 + (x - 24430) * 45

/--
  Full succession tax (droits de succession) in exact centimes for a net estate share
  `partNette` (euros, before personal allowance) inherited under relationship `lien`.
-/
def droitsSuccessionCentimes (lien : LienParente) (partNette : Nat) : Nat :=
  match lien with
  | .conjointPacs => 0  -- Art. 796-0 bis
  | .ligneDirecte =>
      baremeLigneDirecteCentimes (partNette - abattementSuccessionEuros .ligneDirecte)
  | .frereSoeur =>
      baremeFrereSoeurCentimes (partNette - abattementSuccessionEuros .frereSoeur)
  | .neveuNiece =>
      (partNette - abattementSuccessionEuros .neveuNiece) * 55
  | .parent4eDegreAutre =>
      (partNette - abattementSuccessionEuros .parent4eDegreAutre) * 55
  | .nonParent =>
      (partNette - abattementSuccessionEuros .nonParent) * 60

/--
  Succession tax accounting for the cumulative Art. 779 II disability allowance (159,325 €).
-/
def droitsSuccessionAvecHandicapCentimes (lien : LienParente) (handicap : Bool) (partNette : Nat) : Nat :=
  let extraAbat := if handicap then abattementHandicapEuros else 0
  droitsSuccessionCentimes lien (partNette - extraAbat)

-- ============================================================================
-- 3. Kernel-Verified Theorems on CGI Art. 777, 779, 788 IV & 796-0 bis
-- ============================================================================

/-- Helper: a single progressive bracket slice `(min x hi - lo) * rate` is monotone in `x`. -/
private theorem slice_mono (lo hi rate x1 x2 : Nat) (h : x1 ≤ x2) :
    (min x1 hi - lo) * rate ≤ (min x2 hi - lo) * rate := by
  apply Nat.mul_le_mul_right
  omega

/-- Helper: +1 € increases a bracket slice by `rate` inside `[lo, hi)` and `0` outside. -/
private theorem slice_step_in (lo hi rate x : Nat) (hlo : lo ≤ x) (hhi : x < hi) :
    (min (x + 1) hi - lo) * rate = (min x hi - lo) * rate + rate := by
  have hstep : min (x + 1) hi - lo = (min x hi - lo) + 1 := by omega
  rw [hstep, Nat.add_mul, Nat.one_mul]

private theorem slice_step_out (lo hi rate x : Nat) (hout : x < lo ∨ hi ≤ x) :
    (min (x + 1) hi - lo) * rate = (min x hi - lo) * rate := by
  have heq : min (x + 1) hi - lo = min x hi - lo := by omega
  rw [heq]

/-- Theorem 1: Under CGI Art. 796-0 bis, surviving spouse / PACS partner ALWAYS pays 0 €. -/
theorem conjointPacs_always_exempt (e : Nat) :
    droitsSuccessionCentimes .conjointPacs e = 0 := rfl

/-- Theorem 2: Under CGI Art. 779 I, direct-line inheritance tax is strictly ZERO up to 100,000 €. -/
theorem ligneDirecte_zero_up_to_100k (e : Nat) (h : e ≤ 100000) :
    droitsSuccessionCentimes .ligneDirecte e = 0 := by
  have hsub : e - 100000 = 0 := Nat.sub_eq_zero_of_le h
  simp only [droitsSuccessionCentimes, abattementSuccessionEuros, hsub]
  decide

/-- Theorem 3: With Art. 779 II disability allowance, direct-line tax is ZERO up to 259,325 €. -/
theorem ligneDirecte_handicap_zero_up_to_259325 (e : Nat) (h : e ≤ 259325) :
    droitsSuccessionAvecHandicapCentimes .ligneDirecte true e = 0 := by
  unfold droitsSuccessionAvecHandicapCentimes abattementHandicapEuros
  dsimp only
  exact ligneDirecte_zero_up_to_100k (e - 159325) (by omega)

/-- Helper: Monotonicity of the Art. 777 Tableau I direct-line schedule. -/
theorem baremeLigneDirecte_monotone (x1 x2 : Nat) (h : x1 ≤ x2) :
    baremeLigneDirecteCentimes x1 ≤ baremeLigneDirecteCentimes x2 := by
  unfold baremeLigneDirecteCentimes
  dsimp only
  have h1 : min x1 8072 * 5 ≤ min x2 8072 * 5 := Nat.mul_le_mul_right 5 (by omega)
  have h2 := slice_mono 8072 12109 10 x1 x2 h
  have h3 := slice_mono 12109 15932 15 x1 x2 h
  have h4 := slice_mono 15932 552324 20 x1 x2 h
  have h5 := slice_mono 552324 902838 30 x1 x2 h
  have h6 := slice_mono 902838 1805677 40 x1 x2 h
  have h7 : (x1 - 1805677) * 45 ≤ (x2 - 1805677) * 45 := Nat.mul_le_mul_right 45 (by omega)
  exact Nat.add_le_add (Nat.add_le_add (Nat.add_le_add (Nat.add_le_add
    (Nat.add_le_add (Nat.add_le_add h1 h2) h3) h4) h5) h6) h7

/-- Theorem 4: Universal monotonicity — for ALL relationships and ALL estates `e1 ≤ e2`, tax never decreases. -/
theorem droitsSuccession_monotone (lien : LienParente) (e1 e2 : Nat) (h : e1 ≤ e2) :
    droitsSuccessionCentimes lien e1 ≤ droitsSuccessionCentimes lien e2 := by
  cases lien with
  | conjointPacs => exact Nat.le_refl 0
  | ligneDirecte =>
      unfold droitsSuccessionCentimes abattementSuccessionEuros
      exact baremeLigneDirecte_monotone (e1 - 100000) (e2 - 100000) (by omega)
  | frereSoeur =>
      unfold droitsSuccessionCentimes abattementSuccessionEuros baremeFrereSoeurCentimes
      have h1 : min (e1 - 15932) 24430 * 35 ≤ min (e2 - 15932) 24430 * 35 :=
        Nat.mul_le_mul_right 35 (by omega)
      have h2 : (e1 - 15932 - 24430) * 45 ≤ (e2 - 15932 - 24430) * 45 :=
        Nat.mul_le_mul_right 45 (by omega)
      exact Nat.add_le_add h1 h2
  | neveuNiece =>
      unfold droitsSuccessionCentimes abattementSuccessionEuros
      exact Nat.mul_le_mul_right 55 (by omega)
  | parent4eDegreAutre =>
      unfold droitsSuccessionCentimes abattementSuccessionEuros
      exact Nat.mul_le_mul_right 55 (by omega)
  | nonParent =>
      unfold droitsSuccessionCentimes abattementSuccessionEuros
      exact Nat.mul_le_mul_right 60 (by omega)

/-- Helper: Exact ≤ 45% marginal rate bound on Art. 777 Tableau I for ANY taxable share `x`. -/
theorem baremeLigneDirecte_marginal_le_45pct (x : Nat) :
    baremeLigneDirecteCentimes (x + 1) - baremeLigneDirecteCentimes x ≤ 45 := by
  unfold baremeLigneDirecteCentimes
  dsimp only
  by_cases h1 : x < 8072
  · have m1 : min (x + 1) 8072 * 5 = min x 8072 * 5 + 5 := by
      have hm : min (x + 1) 8072 = min x 8072 + 1 := by omega
      rw [hm, Nat.add_mul, Nat.one_mul]
    rw [m1,
        slice_step_out 8072 12109 10 x (Or.inl h1),
        slice_step_out 12109 15932 15 x (Or.inl (by omega)),
        slice_step_out 15932 552324 20 x (Or.inl (by omega)),
        slice_step_out 552324 902838 30 x (Or.inl (by omega)),
        slice_step_out 902838 1805677 40 x (Or.inl (by omega)),
        show x + 1 - 1805677 = x - 1805677 by omega]
    omega
  · have m1 : min (x + 1) 8072 * 5 = min x 8072 * 5 := by
      have hm : min (x + 1) 8072 = min x 8072 := by omega
      rw [hm]
    by_cases h2 : x < 12109
    · rw [m1,
          slice_step_in 8072 12109 10 x (by omega) h2,
          slice_step_out 12109 15932 15 x (Or.inl h2),
          slice_step_out 15932 552324 20 x (Or.inl (by omega)),
          slice_step_out 552324 902838 30 x (Or.inl (by omega)),
          slice_step_out 902838 1805677 40 x (Or.inl (by omega)),
          show x + 1 - 1805677 = x - 1805677 by omega]
      omega
    · by_cases h3 : x < 15932
      · rw [m1,
            slice_step_out 8072 12109 10 x (Or.inr (by omega)),
            slice_step_in 12109 15932 15 x (by omega) h3,
            slice_step_out 15932 552324 20 x (Or.inl h3),
            slice_step_out 552324 902838 30 x (Or.inl (by omega)),
            slice_step_out 902838 1805677 40 x (Or.inl (by omega)),
            show x + 1 - 1805677 = x - 1805677 by omega]
        omega
      · by_cases h4 : x < 552324
        · rw [m1,
              slice_step_out 8072 12109 10 x (Or.inr (by omega)),
              slice_step_out 12109 15932 15 x (Or.inr (by omega)),
              slice_step_in 15932 552324 20 x (by omega) h4,
              slice_step_out 552324 902838 30 x (Or.inl h4),
              slice_step_out 902838 1805677 40 x (Or.inl (by omega)),
              show x + 1 - 1805677 = x - 1805677 by omega]
          omega
        · by_cases h5 : x < 902838
          · rw [m1,
                slice_step_out 8072 12109 10 x (Or.inr (by omega)),
                slice_step_out 12109 15932 15 x (Or.inr (by omega)),
                slice_step_out 15932 552324 20 x (Or.inr (by omega)),
                slice_step_in 552324 902838 30 x (by omega) h5,
                slice_step_out 902838 1805677 40 x (Or.inl h5),
                show x + 1 - 1805677 = x - 1805677 by omega]
            omega
          · by_cases h6 : x < 1805677
            · rw [m1,
                  slice_step_out 8072 12109 10 x (Or.inr (by omega)),
                  slice_step_out 12109 15932 15 x (Or.inr (by omega)),
                  slice_step_out 15932 552324 20 x (Or.inr (by omega)),
                  slice_step_out 552324 902838 30 x (Or.inr (by omega)),
                  slice_step_in 902838 1805677 40 x (by omega) h6,
                  show x + 1 - 1805677 = x - 1805677 by omega]
              omega
            · rw [m1,
                  slice_step_out 8072 12109 10 x (Or.inr (by omega)),
                  slice_step_out 12109 15932 15 x (Or.inr (by omega)),
                  slice_step_out 15932 552324 20 x (Or.inr (by omega)),
                  slice_step_out 552324 902838 30 x (Or.inr (by omega)),
                  slice_step_out 902838 1805677 40 x (Or.inr (by omega))]
              have h7 : x + 1 - 1805677 = (x - 1805677) + 1 := by omega
              rw [h7, Nat.add_mul, Nat.one_mul]
              omega

/-- Theorem 5: Exact ≤ 45% direct-line marginal tax rate bound for ALL estates `e : Nat`. -/
theorem ligneDirecte_marginal_le_45pct (e : Nat) :
    droitsSuccessionCentimes .ligneDirecte (e + 1) - droitsSuccessionCentimes .ligneDirecte e ≤ 45 := by
  by_cases h : e < 100000
  · rw [ligneDirecte_zero_up_to_100k (e + 1) (by omega),
        ligneDirecte_zero_up_to_100k e (by omega)]
    omega
  · unfold droitsSuccessionCentimes abattementSuccessionEuros
    have hstep : e + 1 - 100000 = (e - 100000) + 1 := by omega
    rw [hstep]
    exact baremeLigneDirecte_marginal_le_45pct (e - 100000)

/-- Theorem 6: Direct-line inheritance tax has NO bracket cliff anywhere (`≤ +45 centimes` per +1 €). -/
theorem ligneDirecte_no_bracket_cliff (e : Nat) :
    droitsSuccessionCentimes .ligneDirecte (e + 1) ≤
      droitsSuccessionCentimes .ligneDirecte e + 45 := by
  have h := ligneDirecte_marginal_le_45pct e
  omega

/-- Helper: Exact ≤ 45% marginal rate bound on Art. 777 Tableau III (Frères et sœurs). -/
theorem baremeFrereSoeur_marginal_le_45pct (x : Nat) :
    baremeFrereSoeurCentimes (x + 1) - baremeFrereSoeurCentimes x ≤ 45 := by
  unfold baremeFrereSoeurCentimes
  by_cases h2 : x < 24430
  · have m1 : min (x + 1) 24430 = x + 1 := Nat.min_eq_left (Nat.succ_le_of_lt h2)
    have m2 : min x 24430 = x := Nat.min_eq_left (Nat.le_of_lt h2)
    have s1 : x + 1 - 24430 = 0 := Nat.sub_eq_zero_of_le (Nat.succ_le_of_lt h2)
    have s2 : x - 24430 = 0 := Nat.sub_eq_zero_of_le (Nat.le_of_lt h2)
    rw [m1, m2, s1, s2, Nat.add_mul, Nat.one_mul]
    omega
  · have hge : 24430 ≤ x := Nat.le_of_not_lt h2
    have m1 : min (x + 1) 24430 = 24430 := Nat.min_eq_right (Nat.le_succ_of_le hge)
    have m2 : min x 24430 = 24430 := Nat.min_eq_right hge
    have s1 : x + 1 - 24430 = (x - 24430) + 1 := by omega
    rw [m1, m2, s1, Nat.add_mul, Nat.one_mul]
    omega

/-- Theorem 7: Sibling marginal rate is bounded by 45% for ALL estates `e : Nat`. -/
theorem frereSoeur_marginal_le_45pct (e : Nat) :
    droitsSuccessionCentimes .frereSoeur (e + 1) - droitsSuccessionCentimes .frereSoeur e ≤ 45 := by
  by_cases h1 : e < 15932
  · have a1 : e + 1 - 15932 = 0 := Nat.sub_eq_zero_of_le (Nat.succ_le_of_lt h1)
    have a2 : e - 15932 = 0 := Nat.sub_eq_zero_of_le (Nat.le_of_lt h1)
    change baremeFrereSoeurCentimes (e + 1 - 15932) - baremeFrereSoeurCentimes (e - 15932) ≤ 45
    rw [a1, a2]
    decide
  · have hstep : e + 1 - 15932 = (e - 15932) + 1 := by omega
    change baremeFrereSoeurCentimes (e + 1 - 15932) - baremeFrereSoeurCentimes (e - 15932) ≤ 45
    rw [hstep]
    exact baremeFrereSoeur_marginal_le_45pct (e - 15932)

/-- Theorem 8: Unrelated heir marginal rate is bounded by 60% for ALL estates `e : Nat`. -/
theorem nonParent_marginal_le_60pct (e : Nat) :
    droitsSuccessionCentimes .nonParent (e + 1) - droitsSuccessionCentimes .nonParent e ≤ 60 := by
  simp only [droitsSuccessionCentimes, abattementSuccessionEuros]
  omega

/-- Helper: Total direct-line tax never exceeds 45% of taxable share `x` (by induction from the ≤45% marginal bound). -/
theorem baremeLigneDirecte_le_45pct (x : Nat) :
    baremeLigneDirecteCentimes x ≤ x * 45 := by
  induction x with
  | zero => decide
  | succ n ih =>
      have hstep := baremeLigneDirecte_marginal_le_45pct n
      omega

/--
  Theorem 9 (Direct Line vs. Unrelated Heir Dominance — Universal):
  For EVERY estate `e : Nat`, a direct-line heir ALWAYS pays strictly less than or equal
  to an unrelated heir (both because of the 100k € vs. 1,594 € allowance AND ≤45% vs. 60% rates).
-/
theorem ligneDirecte_le_nonParent (e : Nat) :
    droitsSuccessionCentimes .ligneDirecte e ≤ droitsSuccessionCentimes .nonParent e := by
  change baremeLigneDirecteCentimes (e - 100000) ≤ (e - 1594) * 60
  exact Nat.le_trans (baremeLigneDirecte_le_45pct (e - 100000)) (by omega)

/--
  Theorem 10 (Exact Statutory Benchmarks & Family-Relationship Gap):
    - Direct line on 200,000 € (100k € taxable): **18,194.35 €** (`1,819,435` centimes)
    - Sibling on 200,000 € (184,068 € taxable): **80,387.60 €** (`8,038,760` centimes)
    - Nephew/niece on 200,000 € (192,033 € taxable): **105,618.15 €** (`10,561,815` centimes)
    - Unrelated heir on 200,000 € (198,406 € taxable): **119,043.60 €** (`11,904,360` centimes) —
      over 6.5× the direct-line tax!
-/
theorem succession_200k_benchmarks :
    droitsSuccessionCentimes .ligneDirecte 200000 = 1819435 ∧
    droitsSuccessionCentimes .frereSoeur   200000 = 8038760 ∧
    droitsSuccessionCentimes .neveuNiece   200000 = 10561815 ∧
    droitsSuccessionCentimes .nonParent    200000 = 11904360 := by
  decide

end ImpotsLean.Rules.DroitsSuccession
