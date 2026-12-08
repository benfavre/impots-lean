/-
  ImpotsLean.Rules.CFE
  Formalization of the French Cotisation Foncière des Entreprises (CFE) Minimum Base Schedule
  directly from live 2026 CGI Article 1647 D (LEGIARTI000054373077):
    - Turnover ≤ 5,000 €      : 100% EXEMPT (0 €) — hard entry cliff at 5,001 €!
    - 5,001 .. 10,000 €       : base min 250 € .. 597 €
    - 10,001 .. 32,600 €      : base min 250 € .. 1,194 €
    - 32,601 .. 100,000 €     : base min 250 € .. 2,509 €
    - 100,001 .. 250,000 €    : base min 250 € .. 4,183 €
    - 250,001 .. 500,000 €    : base min 250 € .. 5,974 €
    - > 500,000 €             : base min 250 € .. 7,769 €
  Every single one of the 6 statutory thresholds is a discontinuous step-cliff on +1 € of turnover!
-/

namespace ImpotsLean.Rules.CFE

/-- Statutory CFE minimum-base lower bound (euros) when turnover > 5,000 €. -/
def cfeBaseMinPlancher (caEuros : Nat) : Nat :=
  if caEuros ≤ 5000 then 0 else 250

/-- Statutory 2026 CFE minimum-base ceiling (euros, CGI Art. 1647 D I-1) by turnover `caEuros`. -/
def cfeBaseMinPlafond2026 (caEuros : Nat) : Nat :=
  if caEuros ≤ 5000 then 0
  else if caEuros ≤ 10000 then 597
  else if caEuros ≤ 32600 then 1194
  else if caEuros ≤ 100000 then 2509
  else if caEuros ≤ 250000 then 4183
  else if caEuros ≤ 500000 then 5974
  else 7769

/-- Estimated maximum CFE due (centimes) given turnover `caEuros` and municipal CFE rate `tauxBps`
    (basis points, e.g. 2500 = 25.00% municipal rate; ignores 1.12% frais de gestion). -/
def cfeMaxDueCentimes (caEuros tauxBps : Nat) : Nat :=
  (cfeBaseMinPlafond2026 caEuros * tauxBps) / 100

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem cfe_exempt_up_to_5000 (ca tauxBps : Nat) (h : ca ≤ 5000) :
    cfeMaxDueCentimes ca tauxBps = 0 := by
  unfold cfeMaxDueCentimes cfeBaseMinPlafond2026
  simp [h]

/-- KERNEL PROOF OF ALL 6 STATUTORY CFE TURNOVER STEP-CLIFFS (+1 € of CA!): -/
theorem cfe_all_6_turnover_cliffs_2026 :
    cfeBaseMinPlafond2026 5000 = 0 ∧ cfeBaseMinPlafond2026 5001 = 597 ∧
    cfeBaseMinPlafond2026 10000 = 597 ∧ cfeBaseMinPlafond2026 10001 = 1194 ∧
    cfeBaseMinPlafond2026 32600 = 1194 ∧ cfeBaseMinPlafond2026 32601 = 2509 ∧
    cfeBaseMinPlafond2026 100000 = 2509 ∧ cfeBaseMinPlafond2026 100001 = 4183 ∧
    cfeBaseMinPlafond2026 250000 = 4183 ∧ cfeBaseMinPlafond2026 250001 = 5974 ∧
    cfeBaseMinPlafond2026 500000 = 5974 ∧ cfeBaseMinPlafond2026 500001 = 7769 := by decide

theorem cfe_base_plafond_monotone (c1 c2 : Nat) (h : c1 ≤ c2) :
    cfeBaseMinPlafond2026 c1 ≤ cfeBaseMinPlafond2026 c2 := by
  unfold cfeBaseMinPlafond2026
  split <;> split <;> try omega
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))
  all_goals (try (split <;> try omega))

end ImpotsLean.Rules.CFE
