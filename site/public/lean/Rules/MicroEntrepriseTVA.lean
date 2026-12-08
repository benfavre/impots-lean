/-
  ImpotsLean.Rules.MicroEntrepriseTVA
  Formalization of 2026 French Micro-Entreprise & TVA Franchise en base rules
  directly from live Dec 2026 CGI text:
    - CGI Art. 50-0 (Micro-BIC, 2026 triennial ceilings: 203,100 € / 83,600 € / 15,000 €)
    - CGI Art. 102 ter (Micro-BNC, LEGIARTI000054373747, effective 2026-07-01: 83,600 €, 34%)
    - CGI Art. 293 B (TVA Franchise en base, LEGIARTI000052488142: 85,000/93,500 € & 37,500/41,250 €)
-/

namespace ImpotsLean.Rules.MicroTVA

inductive ActiviteMicro where
  | bicVente                  -- Art. 50-0 1°: 203 100 €, abattement 71%
  | bicService                -- Art. 50-0 2°: 83 600 €, abattement 50%
  | bicMeubleTourismeNonClasse -- Art. 50-0 1° bis (Loi Le Meur): 15 000 €, abattement 30%
  | bnc                       -- Art. 102 ter: 83 600 €, abattement 34%
  deriving DecidableEq, Repr

/-- Exact 2026 statutory turnover ceiling (euros HT). -/
def plafondCA2026 : ActiviteMicro → Nat
  | .bicVente                   => 203100
  | .bicService                 => 83600
  | .bicMeubleTourismeNonClasse => 15000
  | .bnc                        => 83600

/-- Exact 2026 statutory flat-rate abatement percentage. -/
def abattementPct2026 : ActiviteMicro → Nat
  | .bicVente                   => 71
  | .bicService                 => 50
  | .bicMeubleTourismeNonClasse => 30
  | .bnc                        => 34

/-- Minimum statutory abatement under CGI Art. 50-0 and Art. 102 ter: 305 €. -/
def abattementMinEuros : Nat := 305

def eligibleMicro2026 (act : ActiviteMicro) (caPrevYear : Nat) : Bool :=
  decide (caPrevYear ≤ plafondCA2026 act)

/-- Statutory flat-rate abatement in euros (capped at CA so taxable income never goes negative). -/
def abattementEuros (act : ActiviteMicro) (ca : Nat) : Nat :=
  let pctAbat := (ca * abattementPct2026 act) / 100
  min ca (max pctAbat abattementMinEuros)

/-- Net taxable micro-entreprise profit (euros). -/
def beneficeImposableMicro (act : ActiviteMicro) (ca : Nat) : Nat :=
  ca - abattementEuros act ca

-- ============================================================================
-- TVA Franchise en base — CGI Art. 293 B (LEGIARTI000052488142)
-- ============================================================================

inductive CategorieTVA where
  | biensEtHebergement  -- 85 000 € (N-1) / 93 500 € (N)
  | prestationsServices -- 37 500 € (N-1) / 41 250 € (N)
  deriving DecidableEq, Repr

def tvaSeuilBase : CategorieTVA → Nat
  | .biensEtHebergement  => 85000
  | .prestationsServices => 37500

def tvaSeuilMajore : CategorieTVA → Nat
  | .biensEtHebergement  => 93500
  | .prestationsServices => 41250

/-- True iff exempt from TVA under CGI Art. 293 B I (both N-1 base ceiling & N majoré ceiling respected). -/
def eligibleFranchiseTVA (cat : CategorieTVA) (caPrev caCurr : Nat) : Bool :=
  decide (caPrev ≤ tvaSeuilBase cat) && decide (caCurr ≤ tvaSeuilMajore cat)

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

/-- Theorem 1: Taxable micro-entreprise profit NEVER exceeds turnover CA. -/
theorem micro_benefice_le_ca (act : ActiviteMicro) (ca : Nat) :
    beneficeImposableMicro act ca ≤ ca := by
  unfold beneficeImposableMicro
  omega

/-- Theorem 2: For any turnover ≥ 305 €, the statutory abatement is at least 305 €. -/
theorem micro_abattement_at_least_305 (act : ActiviteMicro) (ca : Nat) (h : 305 ≤ ca) :
    305 ≤ abattementEuros act ca := by
  unfold abattementEuros abattementMinEuros
  exact Nat.le_min.mpr ⟨h, Nat.le_max_right _ _⟩

/-- Theorem 3: For every TVA category, the Art. 293 B majoré ceiling strictly exceeds the base ceiling (10% buffer). -/
theorem tva_seuil_majore_gt_base (cat : CategorieTVA) :
    tvaSeuilBase cat < tvaSeuilMajore cat := by
  cases cat <;> decide

/--
  Theorem 4 (2026 Loi Le Meur Meublé de Tourisme Cliff — CGI Art. 50-0 1° bis):
  Crossing 15,000 € -> 15,001 € disqualifies a non-classified furnished tourist rental
  from micro-BIC (30% abatement) and forces regime réel.
-/
theorem micro_meuble_tourisme_15k_cliff :
    eligibleMicro2026 .bicMeubleTourismeNonClasse 15000 = true ∧
    eligibleMicro2026 .bicMeubleTourismeNonClasse 15001 = false := by
  decide

/--
  Theorem 5 (Decoupling between Micro-BIC/BNC ceiling and TVA Franchise ceiling in 2026!):
  A service micro-entrepreneur with 50,000 € turnover qualifies for Micro-BIC/BNC (≤ 83,600 €)
  but LOSES TVA franchise en base (> 41,250 €) — a real 42,350 € "TVA-but-still-Micro" zone!
-/
theorem micro_eligible_but_tva_liable_zone_2026 :
    eligibleMicro2026 .bnc 50000 = true ∧
    eligibleFranchiseTVA .prestationsServices 50000 50000 = false := by
  decide

end ImpotsLean.Rules.MicroTVA
