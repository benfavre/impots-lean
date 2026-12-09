/-
  ImpotsLean.World.EUModels
  Formal Lean 4 tax models for ALL 27 European Union Member States (EU-27),
  encoding 2025/2026 statutory progressive/flat PIT schedules, social security
  rates & caps, and VAT/CIT/CGT headline rates in exact integer basis points.
-/
import ImpotsLean.World.Core

namespace ImpotsLean.World.EU

open ImpotsLean.World

def france : CountryModel := {
  iso3 := "FRA", nameEn := "France"
  statutorySource := "CGI Art. 197 (LOI 2026-103) & CSS Art. L241-13"
  eu27 := true, oecd := true
  empSsBps := 2200, erSsBps := 3950, ssCapEur := 0
  vatBps := 2000, citBps := 2500, cgtBps := 3140
  pit := [⟨some 11600, 0⟩, ⟨some 29579, 1100⟩, ⟨some 84577, 3000⟩, ⟨some 181917, 4100⟩, ⟨none, 4500⟩]
}

def germany : CountryModel := {
  iso3 := "DEU", nameEn := "Germany"
  statutorySource := "EStG §32a (2026), SolZG §4 & SGB VI BBG"
  eu27 := true, oecd := true
  empSsBps := 2040, erSsBps := 2040, ssCapEur := 96600
  vatBps := 1900, citBps := 2990, cgtBps := 2638
  pit := [⟨some 12096, 0⟩, ⟨some 17443, 1800⟩, ⟨some 68480, 3100⟩, ⟨some 277825, 4200⟩, ⟨none, 4500⟩]
}

def spain : CountryModel := {
  iso3 := "ESP", nameEn := "Spain"
  statutorySource := "Ley 35/2006 del IRPF & LGSS Base Máxima"
  eu27 := true, oecd := true
  empSsBps := 650, erSsBps := 3050, ssCapEur := 58914
  vatBps := 2100, citBps := 2500, cgtBps := 2600
  pit := [⟨some 12450, 1900⟩, ⟨some 20200, 2400⟩, ⟨some 35200, 3000⟩, ⟨some 60000, 3700⟩, ⟨some 300000, 4500⟩, ⟨none, 4700⟩]
}

def italy : CountryModel := {
  iso3 := "ITA", nameEn := "Italy"
  statutorySource := "TUIR Art. 11 (DPR 917/1986) IRPEF 2026"
  eu27 := true, oecd := true
  empSsBps := 920, erSsBps := 3000, ssCapEur := 119650
  vatBps := 2200, citBps := 2400, cgtBps := 2600
  pit := [⟨some 8500, 0⟩, ⟨some 28000, 2300⟩, ⟨some 50000, 3500⟩, ⟨none, 4300⟩]
}

def belgium : CountryModel := {
  iso3 := "BEL", nameEn := "Belgium"
  statutorySource := "CIR 92 Art. 130 (IPP) & Loi ONSS 27/06/1969"
  eu27 := true, oecd := true
  empSsBps := 1307, erSsBps := 2500, ssCapEur := 0
  vatBps := 2100, citBps := 2500, cgtBps := 0
  pit := [⟨some 10570, 0⟩, ⟨some 15820, 2500⟩, ⟨some 27920, 4000⟩, ⟨some 48320, 4500⟩, ⟨none, 5000⟩]
}

def netherlands : CountryModel := {
  iso3 := "NLD", nameEn := "Netherlands"
  statutorySource := "Wet IB 2001 Art. 2.10 (Box 1) & Wfsv"
  eu27 := true, oecd := true
  empSsBps := 1200, erSsBps := 1250, ssCapEur := 75624
  vatBps := 2100, citBps := 2580, cgtBps := 3600
  pit := [⟨some 38441, 2400⟩, ⟨some 76817, 3750⟩, ⟨none, 4950⟩]
}

def luxembourg : CountryModel := {
  iso3 := "LUX", nameEn := "Luxembourg"
  statutorySource := "Loi modifiée du 4 décembre 1967 (LIR Art. 118)"
  eu27 := true, oecd := true
  empSsBps := 1245, erSsBps := 1350, ssCapEur := 158000
  vatBps := 1700, citBps := 2390, cgtBps := 0
  pit := [⟨some 12438, 0⟩, ⟨some 24000, 1400⟩, ⟨some 45000, 2800⟩, ⟨some 100000, 3900⟩, ⟨some 220788, 4100⟩, ⟨none, 4580⟩]
}

def ireland : CountryModel := {
  iso3 := "IRL", nameEn := "Ireland"
  statutorySource := "Taxes Consolidation Act 1997 (IT, USC & PRSI)"
  eu27 := true, oecd := true
  empSsBps := 410, erSsBps := 1115, ssCapEur := 0
  vatBps := 2300, citBps := 1250, cgtBps := 3300
  pit := [⟨some 18000, 0⟩, ⟨some 44000, 2000⟩, ⟨none, 4400⟩]
}

def portugal : CountryModel := {
  iso3 := "PRT", nameEn := "Portugal"
  statutorySource := "Código do IRS (CIRS Art. 68) & Código Contributivo"
  eu27 := true, oecd := true
  empSsBps := 1100, erSsBps := 2375, ssCapEur := 0
  vatBps := 2300, citBps := 2100, cgtBps := 2800
  pit := [⟨some 8059, 1300⟩, ⟨some 16472, 2200⟩, ⟨some 28000, 3200⟩, ⟨some 45000, 4000⟩, ⟨some 83696, 4500⟩, ⟨none, 4800⟩]
}

def austria : CountryModel := {
  iso3 := "AUT", nameEn := "Austria"
  statutorySource := "EStG 1988 §33 & ASVG §45 Höchstbeitragsgrundlage"
  eu27 := true, oecd := true
  empSsBps := 1810, erSsBps := 2120, ssCapEur := 89000
  vatBps := 2000, citBps := 2300, cgtBps := 2750
  pit := [⟨some 13308, 0⟩, ⟨some 21617, 2000⟩, ⟨some 35836, 3000⟩, ⟨some 69166, 4000⟩, ⟨some 103072, 4800⟩, ⟨none, 5000⟩]
}

def sweden : CountryModel := {
  iso3 := "SWE", nameEn := "Sweden"
  statutorySource := "Inkomstskattelag (1999:1229) 65 kap. & Socialavgiftslagen"
  eu27 := true, oecd := true
  empSsBps := 700, erSsBps := 3142, ssCapEur := 56000
  vatBps := 2500, citBps := 2060, cgtBps := 3000
  pit := [⟨some 54000, 3200⟩, ⟨none, 5200⟩]
}

def denmark : CountryModel := {
  iso3 := "DNK", nameEn := "Denmark"
  statutorySource := "Personskatteloven (LBK nr. 1284) & AM-bidragsloven"
  eu27 := true, oecd := true
  empSsBps := 800, erSsBps := 50, ssCapEur := 0
  vatBps := 2500, citBps := 2200, cgtBps := 4200
  pit := [⟨some 6800, 0⟩, ⟨some 79000, 3700⟩, ⟨none, 5200⟩]
}

def finland : CountryModel := {
  iso3 := "FIN", nameEn := "Finland"
  statutorySource := "Tuloverolaki (1535/1992) & Arvonlisäverolaki (25.5%)"
  eu27 := true, oecd := true
  empSsBps := 950, erSsBps := 2050, ssCapEur := 0
  vatBps := 2550, citBps := 2000, cgtBps := 3400
  pit := [⟨some 21200, 1900⟩, ⟨some 45000, 3100⟩, ⟨some 88200, 4200⟩, ⟨none, 5100⟩]
}

def poland : CountryModel := {
  iso3 := "POL", nameEn := "Poland"
  statutorySource := "Ustawa o podatku dochodowym od osób fizycznych (Art. 27)"
  eu27 := true, oecd := true
  empSsBps := 2150, erSsBps := 2050, ssCapEur := 62000
  vatBps := 2300, citBps := 1900, cgtBps := 1900
  pit := [⟨some 7000, 0⟩, ⟨some 28000, 1200⟩, ⟨none, 3200⟩]
}

def czechia : CountryModel := {
  iso3 := "CZE", nameEn := "Czechia"
  statutorySource := "Zákon č. 586/1992 Sb. o daních z příjmů (§16)"
  eu27 := true, oecd := true
  empSsBps := 1160, erSsBps := 3380, ssCapEur := 85000
  vatBps := 2100, citBps := 2100, cgtBps := 1500
  pit := [⟨some 62000, 1500⟩, ⟨none, 2300⟩]
}

def greece : CountryModel := {
  iso3 := "GRC", nameEn := "Greece"
  statutorySource := "Income Tax Code Law 4172/2013 Art. 15 & EFKA"
  eu27 := true, oecd := true
  empSsBps := 1390, erSsBps := 2230, ssCapEur := 88000
  vatBps := 2400, citBps := 2200, cgtBps := 1500
  pit := [⟨some 10000, 900⟩, ⟨some 20000, 2200⟩, ⟨some 30000, 2800⟩, ⟨some 40000, 3600⟩, ⟨none, 4400⟩]
}

def estonia : CountryModel := {
  iso3 := "EST", nameEn := "Estonia"
  statutorySource := "Tulumaksuseadus (Income Tax Act §4 — 22% Flat PIT)"
  eu27 := true, oecd := true
  empSsBps := 360, erSsBps := 3380, ssCapEur := 0
  vatBps := 2200, citBps := 2200, cgtBps := 2200
  pit := [⟨some 7848, 0⟩, ⟨none, 2200⟩]
}

def latvia : CountryModel := {
  iso3 := "LVA", nameEn := "Latvia"
  statutorySource := "Likums par iedzīvotāju ienākuma nodokli (Art. 15)"
  eu27 := true, oecd := true
  empSsBps := 1050, erSsBps := 2360, ssCapEur := 105300
  vatBps := 2100, citBps := 2000, cgtBps := 2550
  pit := [⟨some 105300, 2550⟩, ⟨none, 3300⟩]
}

def lithuania : CountryModel := {
  iso3 := "LTU", nameEn := "Lithuania"
  statutorySource := "Gyventojų pajamų mokesčio įstatymas (GPMĮ Art. 6)"
  eu27 := true, oecd := true
  empSsBps := 1950, erSsBps := 177, ssCapEur := 126000
  vatBps := 2100, citBps := 1600, cgtBps := 1500
  pit := [⟨some 126000, 2000⟩, ⟨none, 3200⟩]
}

def hungary : CountryModel := {
  iso3 := "HUN", nameEn := "Hungary"
  statutorySource := "1995. évi CXVII. törvény (Szja — 15% Flat PIT) & Áfa (27%)"
  eu27 := true, oecd := true
  empSsBps := 1850, erSsBps := 1300, ssCapEur := 0
  vatBps := 2700, citBps := 900, cgtBps := 1500
  pit := [⟨none, 1500⟩]
}

def romania : CountryModel := {
  iso3 := "ROU", nameEn := "Romania"
  statutorySource := "Legea nr. 227/2015 privind Codul fiscal (Art. 64 — 10% Flat)"
  eu27 := true, oecd := false
  empSsBps := 3500, erSsBps := 225, ssCapEur := 0
  vatBps := 1900, citBps := 1600, cgtBps := 1000
  pit := [⟨none, 1000⟩]
}

def bulgaria : CountryModel := {
  iso3 := "BGR", nameEn := "Bulgaria"
  statutorySource := "ZDDFL (ЗДДФЛ Art. 48 — 10% Flat PIT & CIT)"
  eu27 := true, oecd := false
  empSsBps := 1378, erSsBps := 1892, ssCapEur := 23000
  vatBps := 2000, citBps := 1000, cgtBps := 1000
  pit := [⟨none, 1000⟩]
}

def croatia : CountryModel := {
  iso3 := "HRV", nameEn := "Croatia"
  statutorySource := "Zakon o porezu na dohodak (NN 115/16 & 114/23)"
  eu27 := true, oecd := false
  empSsBps := 2000, erSsBps := 1650, ssCapEur := 0
  vatBps := 2500, citBps := 1800, cgtBps := 1200
  pit := [⟨some 7200, 0⟩, ⟨some 60000, 2360⟩, ⟨none, 3540⟩]
}

def slovakia : CountryModel := {
  iso3 := "SVK", nameEn := "Slovakia"
  statutorySource := "Zákon č. 595/2003 Z.z. o dani z príjmov (§15)"
  eu27 := true, oecd := true
  empSsBps := 1340, erSsBps := 3620, ssCapEur := 0
  vatBps := 2300, citBps := 2100, cgtBps := 1900
  pit := [⟨some 5600, 0⟩, ⟨some 48441, 1900⟩, ⟨none, 2500⟩]
}

def slovenia : CountryModel := {
  iso3 := "SVN", nameEn := "Slovenia"
  statutorySource := "Zakon o dohodnini (ZDoh-2 Art. 122)"
  eu27 := true, oecd := true
  empSsBps := 2210, erSsBps := 1610, ssCapEur := 0
  vatBps := 2200, citBps := 2200, cgtBps := 2500
  pit := [⟨some 5000, 0⟩, ⟨some 9210, 1600⟩, ⟨some 27089, 2600⟩, ⟨some 54178, 3300⟩, ⟨some 78016, 3900⟩, ⟨none, 5000⟩]
}

def malta : CountryModel := {
  iso3 := "MLT", nameEn := "Malta"
  statutorySource := "Income Tax Act (Cap. 123 Art. 56) & Social Security Act"
  eu27 := true, oecd := false
  empSsBps := 1000, erSsBps := 1000, ssCapEur := 28000
  vatBps := 1800, citBps := 3500, cgtBps := 0
  pit := [⟨some 12000, 0⟩, ⟨some 16000, 1500⟩, ⟨some 60000, 2500⟩, ⟨none, 3500⟩]
}

def cyprus : CountryModel := {
  iso3 := "CYP", nameEn := "Cyprus"
  statutorySource := "Income Tax Law 118(I)/2002 (2nd Schedule) & GeSY"
  eu27 := true, oecd := false
  empSsBps := 1145, erSsBps := 1170, ssCapEur := 66612
  vatBps := 1900, citBps := 1250, cgtBps := 0
  pit := [⟨some 19500, 0⟩, ⟨some 28000, 2000⟩, ⟨some 36300, 2500⟩, ⟨some 60000, 3000⟩, ⟨none, 3500⟩]
}

/-- Complete list of all 27 European Union Member States. -/
def eu27Models : List CountryModel := [
  france, germany, spain, italy, belgium, netherlands, luxembourg, ireland,
  portugal, austria, sweden, denmark, finland, poland, czechia, greece,
  estonia, latvia, lithuania, hungary, romania, bulgaria, croatia, slovakia,
  slovenia, malta, cyprus
]

/-- Kernel-verified theorem: exactly 27 EU Member States encoded. -/
theorem eu27_exact_count : eu27Models.length = 27 := by decide

/-- Kernel-verified theorem: ALL 27 EU Member States pass statutory well-formedness. -/
theorem eu27_all_well_formed : eu27Models.all CountryModel.isWellFormedBool = true := by decide

/-- Kernel-verified theorem (EU VAT Directive 2006/112/EC Art. 97 compliance):
    Every single EU-27 Member State maintains a standard VAT rate ≥ 15.0% (1,500 bps). -/
theorem eu27_vat_directive_art97_compliance :
    eu27Models.all (fun m => decide (m.vatBps ≥ 1500)) = true := by decide

/-- Kernel-verified theorem: Luxembourg has the lowest standard VAT in the EU-27 (17.0%),
    and Hungary has the highest standard VAT in the EU-27 (27.0%). -/
theorem eu27_vat_min_lux_max_hun :
    eu27Models.all (fun m => decide (luxembourg.vatBps ≤ m.vatBps ∧ m.vatBps ≤ hungary.vatBps)) = true := by
  decide

end ImpotsLean.World.EU
