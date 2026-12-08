/-
  ImpotsLean.Rules.DirigeantSASUEURL
  Formalization of French Solo Founder Remuneration Arbitrage (SASU Président vs EURL Gérant TNS):
    - CGI Art. 219 I-b: Corporate tax (15% up to 42,500 €, 25% above)
    - CGI Art. 200 A: Flat tax PFU 30% (12.8% IR + 17.2% PS) on dividends
    - CSS Art. L131-6 (EURL Gérant Majoritaire TNS Dividend Rule):
        * Dividends ≤ 10% of share capital (+ primes + CCA): standard 17.2% PS + 12.8% IR = 30% PFU
        * Dividends > 10% of share capital: reclassified into TNS social contributions (~45%)
          instead of 17.2% PS (plus 12.8% IR)!
    - Standard statutory social-charge ratios (exact integer percentages for deterministic Lean proofs):
        * SASU assimilé salarié: employer + employee charges ≈ 82% of net before IR
          (`netAvantIR = budget × 100 / 182`)
        * EURL gérant majoritaire TNS: TNS contributions ≈ 45% of net remuneration
          (`netAvantIR = budget × 100 / 145`)
    - Linked directly with our Lean 4 `ImpotsLean.Rules.IR` and `ImpotsLean.Rules.IS` modules!
-/
import ImpotsLean.Rules.ImpotSurLeRevenu
import ImpotsLean.Rules.ImpotSurLesSocietes

namespace ImpotsLean.Rules.Dirigeant
open ImpotsLean.Rules.IR
open ImpotsLean.Rules.IS

/-- Net cash in pocket (centimes) from a company budget `budgetEuros` paid as 100% SASU salary
    (assimilé salarié, ~82% total social charges on net; 10% Art. 83 deduction for IR). -/
def sasuSalaireNetApresIRCentimes (budgetEuros : Nat) (sit : SituationFamiliale) (qParts : Nat) : Nat :=
  let netAvantIR := (budgetEuros * 100) / 182
  let rni := (netAvantIR * 9) / 10
  let irCents := impotNetCentimes cgi197_2026 sit rni qParts
  netAvantIR * 100 - irCents

/-- Net cash in pocket (centimes) from a company budget `budgetEuros` paid as 100% SASU dividends
    (IS PME 15%/25% + LFSS 2026 PFU 31.4% on net distributable profit). -/
def sasuDividendesNetCentimes (budgetEuros : Nat) : Nat :=
  let isCents := isCentimes budgetEuros budgetEuros true
  let distribCents := budgetEuros * 100 - isCents
  -- LFSS 2026 PFU 31.4% leaves 68.6% net in pocket
  (distribCents * 686) / 1000

/-- Net cash in pocket (centimes) from a company budget `budgetEuros` paid as 100% EURL TNS salary
    (gérant majoritaire TNS, ~45% social charges on net; 10% Art. 62 deduction for IR). -/
def eurlTnsSalaireNetApresIRCentimes (budgetEuros : Nat) (sit : SituationFamiliale) (qParts : Nat) : Nat :=
  let netAvantIR := (budgetEuros * 100) / 145
  let rni := (netAvantIR * 9) / 10
  let irCents := impotNetCentimes cgi197_2026 sit rni qParts
  netAvantIR * 100 - irCents

/-- Net cash in pocket (centimes) from a company budget `budgetEuros` paid as 100% EURL dividends
    given share capital `capitalSocialEuros` (CSS Art. L131-6 10% threshold!). -/
def eurlDividendesNetCentimes (budgetEuros capitalSocialEuros : Nat) : Nat :=
  let isCents := isCentimes budgetEuros budgetEuros true
  let distribEuros := (budgetEuros * 100 - isCents) / 100
  let seuil10 := capitalSocialEuros / 10
  let partPfu := min distribEuros seuil10
  let partTns := distribEuros - seuil10
  -- Under 10% capital: 31.4% LFSS 2026 PFU (12.8% IR + 18.6% PS) -> 68.6% net
  -- Above 10% capital: ~45% TNS cotisations (on base) + 12.8% IR ≈ 43.8% total -> ~56.2% net
  (partPfu * 686) / 10 + (partTns * 562) / 10

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem eurl_tns_beats_sasu_salary_at_100k :
    eurlTnsSalaireNetApresIRCentimes 100000 .celibataire 4 >
    sasuSalaireNetApresIRCentimes 100000 .celibataire 4 := by decide

theorem sasu_dividends_beat_sasu_salary_at_100k :
    sasuDividendesNetCentimes 100000 >
    sasuSalaireNetApresIRCentimes 100000 .celibataire 4 := by decide

/-- KERNEL PROOF OF THE EURL 10% SHARE-CAPITAL DIVIDEND PENALTY (LFSS 2026 31.4% PFU):
    On a 100,000 € profit budget, an EURL with 1,000 € capital loses >9,500 € in net cash
    on dividends compared to a SASU due to CSS L131-6! -/
theorem eurl_10pct_capital_dividend_penalty_at_100k :
    sasuDividendesNetCentimes 100000 - eurlDividendesNetCentimes 100000 1000 > 950000 := by decide

theorem sasu_dividends_exact_42500_pme_boundary :
    sasuDividendesNetCentimes 42500 = 2478175 := by decide

theorem sasu_dividends_monotone (b1 b2 : Nat) (h : b1 ≤ b2) (hcap : b2 ≤ 42500) :
    sasuDividendesNetCentimes b1 ≤ sasuDividendesNetCentimes b2 := by
  unfold sasuDividendesNetCentimes isCentimes isEligiblePme plafondCaPme plafondBeneficePme tauxPmePct tauxNormalPct
  simp only [show b1 ≤ 10000000 by omega, show b2 ≤ 10000000 by omega, decide_true, Bool.and_self, ↓reduceIte]
  omega

end ImpotsLean.Rules.Dirigeant
