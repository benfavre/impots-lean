/-
  ImpotsLean.Rules.LPFPrescriptionPenalites
  Formalization of French Tax Audit Statutes of Limitations (Délais de Reprise — LPF)
  & Statutory Penalties / Late Interest (CGI Art. 1727, 1728, 1729):
    - LPF Art. L169 (LEGIARTI000054358875 — IR & IS):
        * Standard right of recovery: 3 years (end of N+3)
        * Extended 10-year deadline: occult activity (activité occulte), fraud flagrance,
          or undisclosed foreign bank / crypto / life-insurance accounts (Art. 1649 A / 1649 bis C)!
    - LPF Art. L176 (LEGIARTI000038595822 — TVA):
        * Standard: 3 years; Occult activity: 10 years
    - LPF Art. L180 & L186 (LEGIARTI000036428464, LEGIARTI000020058462 — IFI & Droits d'enregistrement):
        * 3 years if asset/value clearly revealed in a registered act or IFI return (L180)
        * 6 years if no return filed or further investigation required (L186 — prescription sexennale)
    - CGI Art. 1727 (LEGIARTI000051213330 — Intérêts de retard):
        * 0.20% per month (2.40% / year)
        * Spontaneous rectification ("droit à l'erreur", Art. 1727 V): 50% reduction -> 0.10%/month!
        * Regularization during audit (LPF Art. L62): 30% reduction -> 0.14%/month!
    - CGI Art. 1728 & 1729 (Majorations):
        * 10% late filing without formal notice (Art. 1728 1-a)
        * 40% deliberate omission / non-filing >30d after notice (Art. 1728 1-b / 1729 a)
        * 80% occult activity / abuse of law / fraudulent maneuvers (Art. 1728 1-c / 1729 b-c)
-/

namespace ImpotsLean.Rules.LPF

inductive ImpotControle where
  | irIs           -- LPF Art. L169
  | tva            -- LPF Art. L176
  | ifiEnregDeclare -- LPF Art. L180 (declared / revealed)
  | ifiEnregOmis   -- LPF Art. L186 (unfiled or requires further investigation)
  deriving DecidableEq, Repr

inductive CirconstanceControle where
  | standard            -- Good-faith / standard review
  | depotTardifSansMD   -- Late filing without mise en demeure (10%)
  | manquementDelibere  -- Deliberate omission / >30d after notice (40%)
  | activiteOcculte     -- Occult activity / undisclosed foreign account (10yr + 80%)
  | manoeuvreFrauduleuse -- Fraudulent maneuvers / abuse of law (80%)
  deriving DecidableEq, Repr

inductive ModeRegularisation where
  | aucune             -- Standard assessment (full 0.20%/month)
  | pendantControleL62 -- LPF Art. L62 regularization during audit (-30% interest = 0.14%/month)
  | spontanee1727V     -- CGI Art. 1727 V spontaneous rectification (-50% interest = 0.10%/month)
  deriving DecidableEq, Repr

/-- Exact statutory recovery window in years (LPF Art. L169, L176, L180, L186). -/
def delaiRepriseAnnees (imp : ImpotControle) (circ : CirconstanceControle) : Nat :=
  match circ with
  | .activiteOcculte => 10
  | _ =>
      match imp with
      | .irIs            => 3
      | .tva             => 3
      | .ifiEnregDeclare => 3
      | .ifiEnregOmis    => 6

/-- Exact calendar year on Dec 31 of which the tax authority's right of recovery expires. -/
def anneePrescription (anneeImposition : Nat) (imp : ImpotControle) (circ : CirconstanceControle) : Nat :=
  anneeImposition + delaiRepriseAnnees imp circ

/-- Statutory penalty percentage under CGI Art. 1728 / 1729. -/
def tauxMajorationPct : CirconstanceControle → Nat
  | .standard             => 0
  | .depotTardifSansMD    => 10
  | .manquementDelibere   => 40
  | .activiteOcculte      => 80
  | .manoeuvreFrauduleuse => 80

/-- Monthly late interest rate in basis points (`20 = 0.20%/mo`, `14 = 0.14%/mo`, `10 = 0.10%/mo`). -/
def tauxInteretMensuelBps (mode : ModeRegularisation) (circ : CirconstanceControle) : Nat :=
  -- Art. 1727 V & LPF L62 reductions only apply in good faith (no deliberate breach/fraud)
  match circ with
  | .manquementDelibere | .activiteOcculte | .manoeuvreFrauduleuse => 20
  | _ =>
      match mode with
      | .aucune             => 20
      | .pendantControleL62 => 14
      | .spontanee1727V     => 10

/-- Late interest in exact centimes on `droitsRappelesEuros` over `nbMoisRetard` months. -/
def interetsRetardCentimes (droitsEuros nbMois : Nat) (mode : ModeRegularisation) (circ : CirconstanceControle) : Nat :=
  (droitsEuros * nbMois * tauxInteretMensuelBps mode circ) / 100

/-- Majoration in exact centimes on `droitsRappelesEuros`. -/
def majorationCentimes (droitsEuros : Nat) (circ : CirconstanceControle) : Nat :=
  droitsEuros * tauxMajorationPct circ

/-- Total additional cost (late interest + penalty, excluding principal tax) in exact centimes. -/
def coutTotalPenalitesCentimes (droitsEuros nbMois : Nat) (mode : ModeRegularisation) (circ : CirconstanceControle) : Nat :=
  interetsRetardCentimes droitsEuros nbMois mode circ + majorationCentimes droitsEuros circ

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem lpf_L169_standard_is_3_years (y : Nat) :
    anneePrescription y .irIs .standard = y + 3 := rfl

theorem lpf_L186_omitted_ifi_is_6_years (y : Nat) :
    anneePrescription y .ifiEnregOmis .standard = y + 6 := rfl

theorem lpf_L169_occult_activity_is_10_years (y : Nat) (imp : ImpotControle) :
    anneePrescription y imp .activiteOcculte = y + 10 := rfl

theorem droit_a_lerreur_halves_late_interest (droits mois : Nat) :
    interetsRetardCentimes droits mois .spontanee1727V .standard ≤
    interetsRetardCentimes droits mois .aucune .standard := by
  unfold interetsRetardCentimes tauxInteretMensuelBps
  simp only
  exact Nat.div_le_div_right (Nat.mul_le_mul_left (droits * mois) (by decide : 10 ≤ 20))

theorem fraud_blocks_droit_a_lerreur (droits mois : Nat) :
    interetsRetardCentimes droits mois .spontanee1727V .manoeuvreFrauduleuse =
    interetsRetardCentimes droits mois .aucune .manoeuvreFrauduleuse := rfl

theorem exemple_redressement_50k_24mois_bonne_foi_vs_spontanee :
    coutTotalPenalitesCentimes 50000 24 .aucune .standard = 240000 ∧
    coutTotalPenalitesCentimes 50000 24 .spontanee1727V .standard = 120000 := by decide

theorem exemple_redressement_50k_24mois_activite_occulte :
    coutTotalPenalitesCentimes 50000 24 .aucune .activiteOcculte = 4240000 := by decide

end ImpotsLean.Rules.LPF
