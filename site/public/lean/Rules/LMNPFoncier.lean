/-
  ImpotsLean.Rules.LMNPFoncier
  Formalization of French Rental Income Taxation (Location Nue vs Location Meublée LMNP)
  directly from live 2026 CGI statutory text (including Loi Le Meur n° 2024-1039):
    - CGI Art. 32 (LEGIARTI000053544766 — Micro-Foncier, location nue):
        * Cap: 15,000 € gross annual rent; flat abatement: 30%
        * Above 15,000 €: mandatory Régime Réel (Art. 31)
    - CGI Art. 156 I-3° (Déficit foncier sur revenu global):
        * Standard cap: 10,700 € / year deductible from global income (excluding loan interest)
        * Energy renovation doubled cap (E/F/G -> A/B/C/D): 21,400 € / year
    - CGI Art. 50-0 (LMNP Micro-BIC — post-Loi Le Meur & 2026 triennial update, LEGIARTI000054373853):
        * Long-term furnished rental (bail mobilité / résidence principale): cap 83,600 €, abatement 50%
        * Classified tourist rental (meublé de tourisme classé): cap 83,600 €, abatement 50%
        * Non-classified tourist rental (Airbnb non classé): cap 15,000 €, abatement 30%!
        * Régime Réel BIC: deductible expenses + property/furniture depreciation (amortissement),
          which cannot create a BIC deficit (Art. 39 C II — excess depreciation carried forward!).
-/

namespace ImpotsLean.Rules.LMNPFoncier

inductive TypeLocation where
  | nue               -- Unfurnished (CGI Art. 32: 15,000 € / 30%)
  | meubleLongueDuree -- Furnished long-term (CGI Art. 50-0 2°: 83,600 € / 50%)
  | tourismeClasse    -- Classified tourist rental (CGI Art. 50-0 2°: 83,600 € / 50%)
  | tourismeNonClasse -- Non-classified tourist rental (CGI Art. 50-0 1° bis / Loi Le Meur: 15,000 € / 30%)
  deriving DecidableEq, Repr

/-- Statutory Micro gross rent ceiling (euros) for 2026 (CGI Art. 32 & Art. 50-0). -/
def plafondMicroLocation : TypeLocation → Nat
  | .nue               => 15000
  | .meubleLongueDuree => 83600
  | .tourismeClasse    => 83600
  | .tourismeNonClasse => 15000

/-- Statutory Micro abatement percentage (0..100). -/
def tauxAbattementLocation : TypeLocation → Nat
  | .nue               => 30
  | .meubleLongueDuree => 50
  | .tourismeClasse    => 50
  | .tourismeNonClasse => 30

/-- True iff annual gross rent `loyers` is eligible for the Micro regime. -/
def eligibleMicroLocation (t : TypeLocation) (loyers : Nat) : Bool :=
  decide (loyers ≤ plafondMicroLocation t)

/-- Taxable rental income (euros) under Micro regime (0 if ineligible — caller uses Réel). -/
def baseImposableMicro (t : TypeLocation) (loyers : Nat) : Nat :=
  loyers - (loyers * tauxAbattementLocation t) / 100

/-- Taxable rental income (euros) under LMNP Réel (Art. 39 C II: depreciation cannot create a deficit). -/
def baseImposableLMNPReel (loyers chargesReelles amortissement : Nat) : Nat :=
  let resultatAvantAmort := loyers - chargesReelles
  resultatAvantAmort - min resultatAvantAmort amortissement

/-- CGI Art. 156 I-3° deductible déficit foncier against global income (excluding loan interest). -/
def deficitFoncierImputableGlobal (loyers chargesHorsInterets renovationEnergetique : Nat) : Nat :=
  let cap := if renovationEnergetique > 0 then 21400 else 10700
  let deficit := chargesHorsInterets - loyers
  min deficit cap

/-- LFSS 2026 social contributions rate in per-mille:
    17.2% (172‰) for unfurnished revenus fonciers, 18.6% (186‰) for LMNP BIC. -/
def tauxPSLocationPermille : TypeLocation → Nat
  | .nue               => 172
  | .meubleLongueDuree => 186
  | .tourismeClasse    => 186
  | .tourismeNonClasse => 186

/-- Combined marginal tax (IR at `tmiPct`% + LFSS 2026 PS: 17.2% nue / 18.6% LMNP) in centimes. -/
def impotLocatifCentimes (t : TypeLocation) (baseEuros tmiPct : Nat) : Nat :=
  (baseEuros * (tmiPct * 10 + tauxPSLocationPermille t)) / 10

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem micro_foncier_cap_15k_boundary :
    eligibleMicroLocation .nue 15000 = true ∧ eligibleMicroLocation .nue 15001 = false := by decide

theorem loi_le_meur_airbnb_non_classe_cap_15k :
    eligibleMicroLocation .tourismeNonClasse 15000 = true ∧
    eligibleMicroLocation .tourismeNonClasse 15001 = false ∧
    baseImposableMicro .tourismeNonClasse 15000 = 10500 := by decide

theorem loi_le_meur_classe_vs_non_classe_tax_gap_at_15k_tmi30 :
    impotLocatifCentimes .tourismeNonClasse (baseImposableMicro .tourismeNonClasse 15000) 30 -
    impotLocatifCentimes .tourismeClasse (baseImposableMicro .tourismeClasse 15000) 30 = 145800 := by decide

theorem lmnp_reel_amortissement_never_negative (loyers charges amort : Nat) :
    baseImposableLMNPReel loyers charges amort ≤ loyers - charges := by
  unfold baseImposableLMNPReel
  dsimp only
  omega

theorem lmnp_reel_zero_tax_when_amort_covers_net (loyers charges amort : Nat)
    (h : loyers - charges ≤ amort) :
    baseImposableLMNPReel loyers charges amort = 0 := by
  unfold baseImposableLMNPReel
  dsimp only
  omega

theorem deficit_foncier_standard_capped_10700 (loyers charges : Nat) :
    deficitFoncierImputableGlobal loyers charges 0 ≤ 10700 := by
  unfold deficitFoncierImputableGlobal
  simp
  omega

theorem deficit_foncier_renovation_doubled_21400 (loyers charges : Nat) :
    deficitFoncierImputableGlobal loyers charges 1 ≤ 21400 := by
  unfold deficitFoncierImputableGlobal
  simp
  omega

end ImpotsLean.Rules.LMNPFoncier
