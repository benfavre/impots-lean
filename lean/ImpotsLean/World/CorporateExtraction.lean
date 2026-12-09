/-
  ImpotsLean.World.CorporateExtraction
  Formal Lean 4 verification of end-to-end corporate profit extraction
  (Pre-Tax Profit -> CIT -> Dividend Distribution -> Personal Net Take-Home),
  France Holding Régime Mère-Fille (CGI Art. 145 / 216), Estonia 0% retained
  earnings, Singapore one-tier dividends, and OECD Pillar Two (15% QDMTT floor).
-/
import ImpotsLean.World.Core

namespace ImpotsLean.World.CorporateExtraction

/-- Corporate + Personal dividend extraction model (rates in basis points, 10000 = 100%). -/
structure CorporateHub where
  iso3               : String
  nameEn             : String
  structureName      : String
  citSmallCapEur     : Nat   -- Reduced CIT profit cap (0 if flat CIT)
  citSmallBps        : Nat   -- Reduced CIT rate in bps
  citStdBps          : Nat   -- Standard CIT rate in bps
  personalDivTaxBps  : Nat   -- Personal dividend tax rate in bps (top/flat)
  retainedCitBps     : Nat   -- CIT on retained (undistributed) profit in bps
  deriving DecidableEq, Repr, BEq

/-- Corporate income tax (CIT) on distributed profit in whole euros. -/
def calcCit (h : CorporateHub) (profit : Nat) : Nat :=
  if h.citSmallCapEur == 0 then
    profit * h.citStdBps / 10000
  else
    let low := min profit h.citSmallCapEur
    let high := profit - low
    low * h.citSmallBps / 10000 + high * h.citStdBps / 10000

/-- Net founder take-home in euros when distributing 100% of after-CIT profit as dividends. -/
def founderNetDistributed (h : CorporateHub) (profit : Nat) : Nat :=
  let cit := calcCit h profit
  let afterCit := profit - cit
  let divTax := afterCit * h.personalDivTaxBps / 10000
  afterCit - divTax

/-- Corporate tax when retaining 100% of profit inside the company. -/
def calcRetainedCit (h : CorporateHub) (profit : Nat) : Nat :=
  profit * h.retainedCitBps / 10000

/-- France Holding Régime Mère-Fille (CGI Art. 145 & 216): 5% quote-part taxed at 25% IS = 1.25%. -/
def franceHoldingUpstreamTax (dividendToHolding : Nat) : Nat :=
  (dividendToHolding * 5 / 100) * 25 / 100

/-- Effective CIT after OECD Pillar Two 15% QDMTT top-up for multinationals (> €750M revenue). -/
def pillarTwoEffectiveCitBps (statutoryCitBps : Nat) : Nat :=
  max statutoryCitBps 1500

-- ============================================================================
-- 1. 12 Global Founder & Holding Hubs (2026 Statutory Parameters)
-- ============================================================================

def frSasu : CorporateHub :=
  { iso3 := "FRA", nameEn := "France", structureName := "SASU (PFU 31.4%)"
  , citSmallCapEur := 42500, citSmallBps := 1500, citStdBps := 2500
  , personalDivTaxBps := 3140, retainedCitBps := 2500 }

def eeOu : CorporateHub :=
  { iso3 := "EST", nameEn := "Estonia", structureName := "OÜ (0% retained / 22% dist.)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 2200
  , personalDivTaxBps := 0, retainedCitBps := 0 }

def ieLtd : CorporateHub :=
  { iso3 := "IRL", nameEn := "Ireland", structureName := "Ltd (12.5% trading)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 1250
  , personalDivTaxBps := 5200, retainedCitBps := 1250 }

def chZug : CorporateHub :=
  { iso3 := "CHE", nameEn := "Switzerland (Zug)", structureName := "AG / GmbH (Zug)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 1180
  , personalDivTaxBps := 1100, retainedCitBps := 1180 }

def sgPte : CorporateHub :=
  { iso3 := "SGP", nameEn := "Singapore", structureName := "Pte Ltd (One-Tier)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 1700
  , personalDivTaxBps := 0, retainedCitBps := 1700 }

def aeFreeZone : CorporateHub :=
  { iso3 := "ARE", nameEn := "UAE (Dubai Free Zone)", structureName := "FZCO (QFZP 0%)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 0
  , personalDivTaxBps := 0, retainedCitBps := 0 }

def aeMainland : CorporateHub :=
  { iso3 := "ARE", nameEn := "UAE (Mainland)", structureName := "LLC (9% > AED 375k)"
  , citSmallCapEur := 95000, citSmallBps := 0, citStdBps := 900
  , personalDivTaxBps := 0, retainedCitBps := 900 }

def ukLtd : CorporateHub :=
  { iso3 := "GBR", nameEn := "United Kingdom", structureName := "Ltd (25% CIT + 33.75% div)"
  , citSmallCapEur := 58000, citSmallBps := 1900, citStdBps := 2500
  , personalDivTaxBps := 3375, retainedCitBps := 2500 }

def usDelCCorp : CorporateHub :=
  { iso3 := "USA", nameEn := "United States (Delaware)", structureName := "C-Corp (21% + 23.8%)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 2100
  , personalDivTaxBps := 2380, retainedCitBps := 2100 }

def deGmbh : CorporateHub :=
  { iso3 := "DEU", nameEn := "Germany", structureName := "GmbH (30% + 26.375%)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 3000
  , personalDivTaxBps := 2638, retainedCitBps := 3000 }

def esSl : CorporateHub :=
  { iso3 := "ESP", nameEn := "Spain", structureName := "SL (25% + 26% savings)"
  , citSmallCapEur := 0, citSmallBps := 0, citStdBps := 2500
  , personalDivTaxBps := 2600, retainedCitBps := 2500 }

def ptLda : CorporateHub :=
  { iso3 := "PRT", nameEn := "Portugal", structureName := "Lda (21% + 28%)"
  , citSmallCapEur := 50000, citSmallBps := 1700, citStdBps := 2100
  , personalDivTaxBps := 2800, retainedCitBps := 2100 }

def allCorporateHubs : List CorporateHub := [
  frSasu, eeOu, ieLtd, chZug, sgPte, aeFreeZone,
  aeMainland, ukLtd, usDelCCorp, deGmbh, esSl, ptLda
]

-- ============================================================================
-- 2. Kernel-Verified Corporate Extraction & Structuring Theorems (0 sorry)
-- ============================================================================

/-- Theorem 1: Exact France SASU founder net take-home on €200,000 pre-tax profit (LF 2026 + LFSS 2026). -/
theorem france_sasu_200k_exact_net :
    calcCit frSasu 200000 = 45750 ∧ founderNetDistributed frSasu 200000 = 105816 := by
  decide

/-- Theorem 2: France Holding Régime Mère-Fille (CGI 145/216) costs only €1,928 on €154,250 upstream dividend,
    preserving €46,506 more capital for reinvestment than direct PFU 31.4% distribution. -/
theorem france_holding_mere_fille_reinvestment_exact :
    franceHoldingUpstreamTax 154250 = 1928 ∧
    (154250 - franceHoldingUpstreamTax 154250) - founderNetDistributed frSasu 200000 = 46506 := by
  decide

/-- Theorem 3: Estonia OÜ charges strictly €0 corporate tax on retained earnings at any profit level. -/
theorem estonia_retained_earnings_zero_cit (profit : Nat) :
    calcRetainedCit eeOu profit = 0 := by
  simp [calcRetainedCit, eeOu]

/-- Theorem 4: Singapore one-tier system (17% CIT + 0% dividend) beats France SASU by €60,184 at €200k profit. -/
theorem singapore_one_tier_beats_france_sasu_at_200k :
    founderNetDistributed sgPte 200000 = 166000 ∧
    founderNetDistributed sgPte 200000 - founderNetDistributed frSasu 200000 = 60184 := by
  decide

/-- Theorem 5: UAE QFZP Free Zone delivers €200,000 net on €200,000 profit (0% extraction drag). -/
theorem uae_qfzp_zero_extraction_at_200k :
    founderNetDistributed aeFreeZone 200000 = 200000 := by
  decide

/-- Theorem 6: Switzerland (Zug) beats France SASU by €51,180 at €200,000 pre-tax profit. -/
theorem switzerland_zug_beats_france_sasu_at_200k :
    founderNetDistributed chZug 200000 = 156996 ∧
    founderNetDistributed chZug 200000 - founderNetDistributed frSasu 200000 = 51180 := by
  decide

/-- Theorem 7: At €200,000 pre-tax profit, France SASU (€105,816) slightly beats Germany GmbH (€103,068)
    thanks to France's 15% SME reduced IS tranche on the first €42,500. -/
theorem france_sasu_beats_germany_gmbh_at_200k :
    founderNetDistributed deGmbh 200000 = 103068 ∧
    founderNetDistributed frSasu 200000 > founderNetDistributed deGmbh 200000 := by
  decide

/-- Theorem 8: OECD Pillar Two (15% QDMTT) guarantees ≥ 15% effective CIT across all 12 hubs for MNEs > €750M. -/
theorem pillar_two_global_floor_all_12_hubs :
    allCorporateHubs.all (fun h => pillarTwoEffectiveCitBps h.citStdBps >= 1500) = true := by
  decide

end ImpotsLean.World.CorporateExtraction
