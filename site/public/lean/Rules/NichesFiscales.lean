/-
  ImpotsLean.Rules.NichesFiscales
  Formalization of French Tax Credits & Global Tax-Expenditure Cap (Plafonnement global des niches fiscales)
  directly from live 2026 CGI statutory text:
    - CGI Art. 200-0 A (LEGIARTI000053543258):
        * Standard global cap: 10,000 € / year
        * Extended cap (Outre-mer Art. 199 undecies / SOFICA Art. 199 unvicies): 18,000 € / year
        * Donations (CGI Art. 200) are EXEMPT from the 10,000 € global cap!
    - CGI Art. 199 sexdecies (LEGIARTI000054251333 — Emploi à domicile):
        * 50% tax credit on expenses capped at `min(15,000 €, 12,000 € + 1,500 € × nbEnfants)`
          (or 15,000 €..18,000 € first year).
    - CGI Art. 200 quater B (LEGIARTI000051213135 — Garde d'enfant < 6 ans):
        * 50% tax credit on expenses capped at `3,500 € × nbEnfantsGarde` (max 1,750 €/child).
    - CGI Art. 200 (LEGIARTI000053543932 — Dons aux associations):
        * 75% Coluche up to 1,000 € (max 750 € reduction)
        * 66% on standard gifts (and Coluche overflow), capped at 20% of taxable income (RNI).
-/

namespace ImpotsLean.Rules.NichesFiscales

/-- CGI Art. 200-0 A global tax-expenditure ceiling (euros): 10,000 € standard, 18,000 € with Outre-mer/SOFICA. -/
def plafondGlobalNichesEuros (avecOutreMerSofica : Bool) : Nat :=
  if avecOutreMerSofica then 18000 else 10000

/-- CGI Art. 199 sexdecies home-employment expense ceiling (euros): 12,000 € + 1,500 €/child, max 15,000 €. -/
def plafondDepensesEmploiDomicile (nbEnfants : Nat) : Nat :=
  min 15000 (12000 + nbEnfants * 1500)

/-- CGI Art. 199 sexdecies 50% credit in centimes. -/
def creditEmploiDomicileCentimes (depensesEuros nbEnfants : Nat) : Nat :=
  min depensesEuros (plafondDepensesEmploiDomicile nbEnfants) * 50

/-- CGI Art. 200 quater B 50% childcare (< 6 yrs) credit in centimes (cap 3,500 €/child). -/
def creditGardeEnfantCentimes (depensesEuros nbEnfantsGarde : Nat) : Nat :=
  min depensesEuros (nbEnfantsGarde * 3500) * 50

/-- CGI Art. 200 donations tax reduction (centimes) — EXEMPT from the 10,000 € Art. 200-0 A cap! -/
def reductionDonsCentimes (donColuche donGeneral rniEuros : Nat) : Nat :=
  let part75 := min donColuche 1000
  let colucheOverflow := donColuche - part75
  let cap20Pct := (rniEuros * 20) / 100
  let part66 := min (donGeneral + colucheOverflow) (cap20Pct - min cap20Pct part75)
  part75 * 75 + part66 * 66

/-- Total retained tax advantages (centimes) after applying the Art. 200-0 A global cap to
    capped credits/reductions while keeping Art. 200 donations uncapped. -/
def avantageFiscalRetenuCentimes
    (depDom nbEnf depGarde nbGarde autresNichesCents donColuche donGen rni : Nat)
    (avecOmSofica : Bool) : Nat :=
  let brutPlafonne :=
    creditEmploiDomicileCentimes depDom nbEnf +
    creditGardeEnfantCentimes depGarde nbGarde +
    autresNichesCents
  let capCents := plafondGlobalNichesEuros avecOmSofica * 100
  let retenuPlafonne := min brutPlafonne capCents
  retenuPlafonne + reductionDonsCentimes donColuche donGen rni

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem emploi_domicile_credit_capped_at_7500_eur (dep nbEnf : Nat) :
    creditEmploiDomicileCentimes dep nbEnf ≤ 750000 := by
  unfold creditEmploiDomicileCentimes plafondDepensesEmploiDomicile
  omega

theorem garde_enfant_credit_max_1750_per_child (dep : Nat) :
    creditGardeEnfantCentimes dep 1 ≤ 175000 := by
  unfold creditGardeEnfantCentimes
  omega

theorem coluche_1000_eur_yields_750_eur_reduction :
    reductionDonsCentimes 1000 0 50000 = 75000 := by decide

/-- KERNEL PROOF THAT DONATIONS ESCAPE THE 10,000 € GLOBAL NICHE CAP (CGI Art. 200-0 A):
    Even when capped niches already exceed 10,000 € (e.g. 12,000 €), adding a 1,000 € Coluche
    gift strictly increases retained tax reduction by the full +750 € (to 10,750 €)! -/
theorem donations_escape_10000_global_niche_cap :
    avantageFiscalRetenuCentimes 15000 2 3500 2 300000 1000 0 80000 false = 1075000 := by decide

theorem niches_global_cap_clips_excess_without_donations
    (depDom nbEnf depGarde nbGarde autresCents : Nat) :
    avantageFiscalRetenuCentimes depDom nbEnf depGarde nbGarde autresCents 0 0 100000 false ≤ 1000000 := by
  unfold avantageFiscalRetenuCentimes reductionDonsCentimes plafondGlobalNichesEuros
  simp
  omega

end ImpotsLean.Rules.NichesFiscales
