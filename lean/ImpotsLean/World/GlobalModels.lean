/-
  ImpotsLean.World.GlobalModels
  Formal Lean 4 tax models for 20 non-EU European (UK, Switzerland, Norway,
  Iceland) and major world economies (USA, Canada, Japan, South Korea, Australia,
  New Zealand, Singapore, UAE, Israel, China, India, Brazil, Mexico, Morocco,
  Turkey, Argentina), completing our 47-economy verified registry.
-/
import ImpotsLean.World.Core

namespace ImpotsLean.World.Global

open ImpotsLean.World

def unitedKingdom : CountryModel := {
  iso3 := "GBR", nameEn := "United Kingdom"
  statutorySource := "Income Tax Act 2007 s.10 & s.35 · SSCBA 1992 (NI)"
  eu27 := false, oecd := true
  empSsBps := 800, erSsBps := 1500, ssCapEur := 59000
  vatBps := 2000, citBps := 2500, cgtBps := 2400
  pit := [⟨some 14800, 0⟩, ⟨some 59200, 2000⟩, ⟨some 147500, 4000⟩, ⟨none, 4500⟩]
}

def switzerland : CountryModel := {
  iso3 := "CHE", nameEn := "Switzerland"
  statutorySource := "LIFD / DBG Art. 36 (Confédération) + Cantonal Avg. (ZH/GE)"
  eu27 := false, oecd := true
  empSsBps := 1150, erSsBps := 1150, ssCapEur := 148200
  vatBps := 810, citBps := 1460, cgtBps := 0
  pit := [⟨some 18000, 0⟩, ⟨some 45000, 800⟩, ⟨some 90000, 1500⟩, ⟨some 180000, 2400⟩, ⟨none, 3400⟩]
}

def norway : CountryModel := {
  iso3 := "NOR", nameEn := "Norway"
  statutorySource := "Skatteloven (LOV-1999-03-26-14) Trinnskatt & Folketrygdloven"
  eu27 := false, oecd := true
  empSsBps := 780, erSsBps := 1410, ssCapEur := 0
  vatBps := 2500, citBps := 2200, cgtBps := 3780
  pit := [⟨some 18000, 0⟩, ⟨some 58000, 2400⟩, ⟨some 120000, 3600⟩, ⟨none, 4740⟩]
}

def iceland : CountryModel := {
  iso3 := "ISL", nameEn := "Iceland"
  statutorySource := "Lög nr. 90/2003 um tekjuskatt (Income Tax Act)"
  eu27 := false, oecd := true
  empSsBps := 400, erSsBps := 1150, ssCapEur := 0
  vatBps := 2400, citBps := 2000, cgtBps := 2200
  pit := [⟨some 35000, 3145⟩, ⟨some 98000, 3795⟩, ⟨none, 4625⟩]
}

def unitedStates : CountryModel := {
  iso3 := "USA", nameEn := "United States"
  statutorySource := "26 U.S.C. IRC §1 (Federal) + Avg. State (~5%) & IRC §3101 FICA"
  eu27 := false, oecd := true
  empSsBps := 765, erSsBps := 765, ssCapEur := 162000
  vatBps := 700, citBps := 2580, cgtBps := 2380
  pit := [⟨some 14000, 0⟩, ⟨some 25000, 1400⟩, ⟨some 60000, 1700⟩, ⟨some 115000, 2700⟩, ⟨some 210000, 3000⟩, ⟨some 560000, 3900⟩, ⟨none, 4300⟩]
}

def canada : CountryModel := {
  iso3 := "CAN", nameEn := "Canada"
  statutorySource := "Income Tax Act (R.S.C. 1985, c. 1) Federal + ON/QC Avg."
  eu27 := false, oecd := true
  empSsBps := 740, erSsBps := 780, ssCapEur := 50000
  vatBps := 1300, citBps := 2650, cgtBps := 2670
  pit := [⟨some 10500, 0⟩, ⟨some 38000, 2000⟩, ⟨some 76000, 3000⟩, ⟨some 118000, 4000⟩, ⟨some 170000, 4700⟩, ⟨none, 5300⟩]
}

def japan : CountryModel := {
  iso3 := "JPN", nameEn := "Japan"
  statutorySource := "Shotokuzei-hō (Income Tax Act Art. 89) + Local Resident Tax"
  eu27 := false, oecd := true
  empSsBps := 1480, erSsBps := 1550, ssCapEur := 100000
  vatBps := 1000, citBps := 2970, cgtBps := 2030
  pit := [⟨some 6000, 0⟩, ⟨some 18000, 1500⟩, ⟨some 35000, 2000⟩, ⟨some 60000, 3000⟩, ⟨some 120000, 4300⟩, ⟨none, 5500⟩]
}

def southKorea : CountryModel := {
  iso3 := "KOR", nameEn := "South Korea"
  statutorySource := "Income Tax Act (소득세법 Art. 55) + Local Income Tax (10%)"
  eu27 := false, oecd := true
  empSsBps := 940, erSsBps := 1050, ssCapEur := 80000
  vatBps := 1000, citBps := 2640, cgtBps := 2200
  pit := [⟨some 10000, 660⟩, ⟨some 34000, 1650⟩, ⟨some 62000, 2640⟩, ⟨some 105000, 3850⟩, ⟨none, 4500⟩]
}

def australia : CountryModel := {
  iso3 := "AUS", nameEn := "Australia"
  statutorySource := "Income Tax Rates Act 1986 (Stage 3 Cuts) & Superannuation Act"
  eu27 := false, oecd := true
  empSsBps := 200, erSsBps := 1150, ssCapEur := 0
  vatBps := 1000, citBps := 3000, cgtBps := 2350
  pit := [⟨some 11200, 0⟩, ⟨some 27500, 1600⟩, ⟨some 82000, 3000⟩, ⟨some 116000, 3700⟩, ⟨none, 4500⟩]
}

def newZealand : CountryModel := {
  iso3 := "NZL", nameEn := "New Zealand"
  statutorySource := "Income Tax Act 2007 (Schedule 1) & ACC Earner Levy"
  eu27 := false, oecd := true
  empSsBps := 160, erSsBps := 300, ssCapEur := 0
  vatBps := 1500, citBps := 2800, cgtBps := 0
  pit := [⟨some 9000, 1050⟩, ⟨some 30000, 1750⟩, ⟨some 45000, 3000⟩, ⟨some 105000, 3300⟩, ⟨none, 3900⟩]
}

def singapore : CountryModel := {
  iso3 := "SGP", nameEn := "Singapore"
  statutorySource := "Income Tax Act 1947 (2nd Schedule, YA 2024+) & CPF Act"
  eu27 := false, oecd := false
  empSsBps := 1200, erSsBps := 1000, ssCapEur := 60000
  vatBps := 900, citBps := 1700, cgtBps := 0
  pit := [⟨some 14000, 0⟩, ⟨some 28000, 350⟩, ⟨some 56000, 700⟩, ⟨some 110000, 1150⟩, ⟨some 220000, 1900⟩, ⟨none, 2400⟩]
}

def uae : CountryModel := {
  iso3 := "ARE", nameEn := "United Arab Emirates"
  statutorySource := "UAE Federal Decree-Law No. 47/2022 (0% Personal Income Tax)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 0, ssCapEur := 0
  vatBps := 500, citBps := 900, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def israel : CountryModel := {
  iso3 := "ISR", nameEn := "Israel"
  statutorySource := "Income Tax Ordinance [New Version] §121 & Bituach Leumi"
  eu27 := false, oecd := true
  empSsBps := 1000, erSsBps := 760, ssCapEur := 145000
  vatBps := 1800, citBps := 2300, cgtBps := 2500
  pit := [⟨some 22000, 1000⟩, ⟨some 32000, 1400⟩, ⟨some 50000, 2000⟩, ⟨some 70000, 3100⟩, ⟨some 145000, 3500⟩, ⟨none, 4700⟩]
}

def china : CountryModel := {
  iso3 := "CHN", nameEn := "China"
  statutorySource := "Individual Income Tax Law (个人所得税法 2018 Art. 3)"
  eu27 := false, oecd := false
  empSsBps := 1050, erSsBps := 2600, ssCapEur := 45000
  vatBps := 1300, citBps := 2500, cgtBps := 2000
  pit := [⟨some 8000, 0⟩, ⟨some 13000, 300⟩, ⟨some 27000, 1000⟩, ⟨some 45000, 2000⟩, ⟨some 62000, 2500⟩, ⟨some 95000, 3500⟩, ⟨none, 4500⟩]
}

def india : CountryModel := {
  iso3 := "IND", nameEn := "India"
  statutorySource := "Income-tax Act 1961 s.115BAC (New Regime FY 2025-26)"
  eu27 := false, oecd := false
  empSsBps := 400, erSsBps := 400, ssCapEur := 15000
  vatBps := 1800, citBps := 2520, cgtBps := 1250
  pit := [⟨some 13000, 0⟩, ⟨some 18000, 1000⟩, ⟨some 26000, 2000⟩, ⟨none, 3000⟩]
}

def brazil : CountryModel := {
  iso3 := "BRA", nameEn := "Brazil"
  statutorySource := "Lei nº 7.713/1988 (IRPF) & Emenda Constitucional 132/2023"
  eu27 := false, oecd := false
  empSsBps := 1100, erSsBps := 2800, ssCapEur := 18000
  vatBps := 2650, citBps := 3400, cgtBps := 1500
  pit := [⟨some 5000, 0⟩, ⟨some 9000, 1500⟩, ⟨none, 2750⟩]
}

def mexico : CountryModel := {
  iso3 := "MEX", nameEn := "Mexico"
  statutorySource := "Ley del Impuesto sobre la Renta (LISR Art. 152) & IMSS"
  eu27 := false, oecd := true
  empSsBps := 250, erSsBps := 1600, ssCapEur := 35000
  vatBps := 1600, citBps := 3000, cgtBps := 1000
  pit := [⟨some 6000, 600⟩, ⟨some 18000, 1800⟩, ⟨some 45000, 2800⟩, ⟨none, 3500⟩]
}

def morocco : CountryModel := {
  iso3 := "MAR", nameEn := "Morocco"
  statutorySource := "Code Général des Impôts Marocain Art. 73 (Loi de Finances 2025)"
  eu27 := false, oecd := false
  empSsBps := 670, erSsBps := 2110, ssCapEur := 12000
  vatBps := 2000, citBps := 2000, cgtBps := 1500
  pit := [⟨some 4000, 0⟩, ⟨some 7000, 1000⟩, ⟨some 10000, 2000⟩, ⟨some 18000, 3000⟩, ⟨none, 3700⟩]
}

def turkey : CountryModel := {
  iso3 := "TUR", nameEn := "Turkey"
  statutorySource := "Gelir Vergisi Kanunu No. 193 Art. 103 & SGK"
  eu27 := false, oecd := true
  empSsBps := 1500, erSsBps := 2250, ssCapEur := 55000
  vatBps := 2000, citBps := 2500, cgtBps := 0
  pit := [⟨some 4500, 1500⟩, ⟨some 10000, 2000⟩, ⟨some 28000, 2700⟩, ⟨some 105000, 3500⟩, ⟨none, 4000⟩]
}

def argentina : CountryModel := {
  iso3 := "ARG", nameEn := "Argentina"
  statutorySource := "Ley de Impuesto a las Ganancias 20.628 Art. 94 (Ley 27.743)"
  eu27 := false, oecd := false
  empSsBps := 1700, erSsBps := 2400, ssCapEur := 40000
  vatBps := 2100, citBps := 3500, cgtBps := 1500
  pit := [⟨some 22000, 0⟩, ⟨some 35000, 1500⟩, ⟨some 60000, 2700⟩, ⟨none, 3500⟩]
}

def monaco : CountryModel := {
  iso3 := "MCO", nameEn := "Monaco"
  statutorySource := "Ordonnance Souveraine (0% PIT) & Convention fiscale franco-monégasque 1963"
  eu27 := false, oecd := false
  empSsBps := 1350, erSsBps := 2850, ssCapEur := 0
  vatBps := 2000, citBps := 2500, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def andorra : CountryModel := {
  iso3 := "AND", nameEn := "Andorra"
  statutorySource := "Llei 5/2014 de l'IRPF (10% max) & Llei 11/2012 IGI (4.5%)"
  eu27 := false, oecd := false
  empSsBps := 650, erSsBps := 1550, ssCapEur := 0
  vatBps := 450, citBps := 1000, cgtBps := 1000
  pit := [⟨some 24000, 0⟩, ⟨some 40000, 500⟩, ⟨none, 1000⟩]
}

def serbia : CountryModel := {
  iso3 := "SRB", nameEn := "Serbia"
  statutorySource := "Zakon o porezu na dohodak građana (10% PIT + Annual Surtax)"
  eu27 := false, oecd := false
  empSsBps := 1990, erSsBps := 1515, ssCapEur := 60000
  vatBps := 2000, citBps := 1500, cgtBps := 1500
  pit := [⟨some 40000, 1000⟩, ⟨some 75000, 2000⟩, ⟨none, 2500⟩]
}

def ukraine : CountryModel := {
  iso3 := "UKR", nameEn := "Ukraine"
  statutorySource := "Tax Code of Ukraine Art. 167 (18% PIT + 5% Military Levy)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 2200, ssCapEur := 36000
  vatBps := 2000, citBps := 1800, cgtBps := 2300
  pit := [⟨none, 2300⟩]
}

def hongKong : CountryModel := {
  iso3 := "HKG", nameEn := "Hong Kong SAR"
  statutorySource := "Inland Revenue Ordinance (Cap. 112 s.13 — 15% Standard-Rate Cap)"
  eu27 := false, oecd := false
  empSsBps := 500, erSsBps := 500, ssCapEur := 43000
  vatBps := 0, citBps := 1650, cgtBps := 0
  pit := [⟨some 16000, 0⟩, ⟨some 22000, 200⟩, ⟨some 28000, 600⟩, ⟨some 34000, 1000⟩, ⟨some 40000, 1400⟩, ⟨none, 1500⟩]
}

def saudiArabia : CountryModel := {
  iso3 := "SAU", nameEn := "Saudi Arabia"
  statutorySource := "Income Tax Law M/1 (0% Expat Salary PIT) & VAT Law (15%)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 200, ssCapEur := 0
  vatBps := 1500, citBps := 2000, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def qatar : CountryModel := {
  iso3 := "QAT", nameEn := "Qatar"
  statutorySource := "Law No. 24 of 2018 (0% Personal Income Tax & 0% VAT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 0, ssCapEur := 0
  vatBps := 0, citBps := 1000, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def southAfrica : CountryModel := {
  iso3 := "ZAF", nameEn := "South Africa"
  statutorySource := "Income Tax Act No. 58 of 1962 (SARS Schedule, 18%–45%)"
  eu27 := false, oecd := false
  empSsBps := 100, erSsBps := 200, ssCapEur := 11000
  vatBps := 1500, citBps := 2700, cgtBps := 1800
  pit := [⟨some 5000, 0⟩, ⟨some 12000, 1800⟩, ⟨some 18500, 2600⟩, ⟨some 25500, 3100⟩, ⟨some 33500, 3600⟩, ⟨some 43000, 3900⟩, ⟨some 92000, 4100⟩, ⟨none, 4500⟩]
}

def chile : CountryModel := {
  iso3 := "CHL", nameEn := "Chile"
  statutorySource := "Ley sobre Impuesto a la Renta (DL 824 Art. 43 — Impuesto Único)"
  eu27 := false, oecd := true
  empSsBps := 1700, erSsBps := 450, ssCapEur := 36000
  vatBps := 1900, citBps := 2700, cgtBps := 1000
  pit := [⟨some 10000, 0⟩, ⟨some 22000, 400⟩, ⟨some 36000, 800⟩, ⟨some 51000, 1350⟩, ⟨some 65000, 2300⟩, ⟨some 88000, 3040⟩, ⟨some 110000, 3500⟩, ⟨none, 4000⟩]
}

def colombia : CountryModel := {
  iso3 := "COL", nameEn := "Colombia"
  statutorySource := "Estatuto Tributario Art. 241 (Ley 2277/2022) & Seguridad Social"
  eu27 := false, oecd := true
  empSsBps := 800, erSsBps := 2050, ssCapEur := 65000
  vatBps := 1900, citBps := 3500, cgtBps := 1500
  pit := [⟨some 12000, 0⟩, ⟨some 18500, 1900⟩, ⟨some 45000, 2800⟩, ⟨some 95000, 3300⟩, ⟨none, 3900⟩]
}

def thailand : CountryModel := {
  iso3 := "THA", nameEn := "Thailand"
  statutorySource := "Revenue Code of Thailand Section 48 (5%–35% PIT)"
  eu27 := false, oecd := false
  empSsBps := 500, erSsBps := 500, ssCapEur := 4800
  vatBps := 700, citBps := 2000, cgtBps := 0
  pit := [⟨some 4000, 0⟩, ⟨some 8000, 500⟩, ⟨some 13500, 1000⟩, ⟨some 20000, 1500⟩, ⟨some 27000, 2000⟩, ⟨some 54000, 2500⟩, ⟨some 135000, 3000⟩, ⟨none, 3500⟩]
}

def vietnam : CountryModel := {
  iso3 := "VNM", nameEn := "Viet Nam"
  statutorySource := "Law on Personal Income Tax No. 04/2007/QH12 Art. 22"
  eu27 := false, oecd := false
  empSsBps := 1050, erSsBps := 2150, ssCapEur := 17500
  vatBps := 1000, citBps := 2000, cgtBps := 10
  pit := [⟨some 5000, 0⟩, ⟨some 7200, 500⟩, ⟨some 9500, 1000⟩, ⟨some 13000, 1500⟩, ⟨some 19000, 2000⟩, ⟨some 28000, 2500⟩, ⟨some 42000, 3000⟩, ⟨none, 3500⟩]
}

def indonesia : CountryModel := {
  iso3 := "IDN", nameEn := "Indonesia"
  statutorySource := "Harmonization of Tax Regulations Law (UU HPP No. 7/2021 — PPh 21)"
  eu27 := false, oecd := false
  empSsBps := 400, erSsBps := 1020, ssCapEur := 10000
  vatBps := 1200, citBps := 2200, cgtBps := 10
  pit := [⟨some 3500, 0⟩, ⟨some 7000, 500⟩, ⟨some 18000, 1500⟩, ⟨some 33000, 2500⟩, ⟨some 295000, 3000⟩, ⟨none, 3500⟩]
}

def costaRica : CountryModel := {
  iso3 := "CRI", nameEn := "Costa Rica"
  statutorySource := "Ley del Impuesto sobre la Renta No. 7092 Art. 33 & CCSS"
  eu27 := false, oecd := true
  empSsBps := 1067, erSsBps := 2667, ssCapEur := 0
  vatBps := 1300, citBps := 3000, cgtBps := 1500
  pit := [⟨some 16000, 0⟩, ⟨some 24000, 1000⟩, ⟨some 41000, 1500⟩, ⟨some 82000, 2000⟩, ⟨none, 2500⟩]
}

def russia : CountryModel := {
  iso3 := "RUS", nameEn := "Russian Federation"
  statutorySource := "Tax Code of Russia Art. 224 (Federal Law No. 176-FZ — 2025 5-Bracket PIT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 3000, ssCapEur := 28000
  vatBps := 2000, citBps := 2500, cgtBps := 1500
  pit := [⟨some 24000, 1300⟩, ⟨some 50000, 1500⟩, ⟨some 200000, 1800⟩, ⟨some 500000, 2000⟩, ⟨none, 2200⟩]
}

def kuwait : CountryModel := {
  iso3 := "KWT", nameEn := "Kuwait"
  statutorySource := "Kuwait Income Tax Decree No. 3/1955 & Decree-Law No. 157/2024 (0% PIT · 15% MNE DMTT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 0, ssCapEur := 0
  vatBps := 0, citBps := 1500, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def oman : CountryModel := {
  iso3 := "OMN", nameEn := "Oman"
  statutorySource := "Royal Decree 28/2009 Income Tax Law (0% Salary PIT) & Royal Decree 121/2020 (5% VAT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 0, ssCapEur := 0
  vatBps := 500, citBps := 1500, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def bahrain : CountryModel := {
  iso3 := "BHR", nameEn := "Bahrain"
  statutorySource := "Decree-Law No. 48/2018 (10% VAT) & Decree-Law No. 11/2024 (0% PIT · 15% MNE DMTT)"
  eu27 := false, oecd := false
  empSsBps := 100, erSsBps := 300, ssCapEur := 0
  vatBps := 1000, citBps := 0, cgtBps := 0
  pit := [⟨none, 0⟩]
}

def malaysia : CountryModel := {
  iso3 := "MYS", nameEn := "Malaysia"
  statutorySource := "Income Tax Act 1967 (Schedule 1) & Employees Provident Fund Act 1991"
  eu27 := false, oecd := false
  empSsBps := 1100, erSsBps := 1300, ssCapEur := 0
  vatBps := 800, citBps := 2400, cgtBps := 0
  pit := [⟨some 7000, 0⟩, ⟨some 14000, 600⟩, ⟨some 28000, 1900⟩, ⟨some 55000, 2500⟩, ⟨some 210000, 2800⟩, ⟨none, 3000⟩]
}

def philippines : CountryModel := {
  iso3 := "PHL", nameEn := "Philippines"
  statutorySource := "National Internal Revenue Code (RA 10963 TRAIN Law Sec. 24)"
  eu27 := false, oecd := false
  empSsBps := 450, erSsBps := 950, ssCapEur := 6000
  vatBps := 1200, citBps := 2500, cgtBps := 1500
  pit := [⟨some 4200, 0⟩, ⟨some 6700, 1500⟩, ⟨some 13500, 2000⟩, ⟨some 33500, 2500⟩, ⟨some 134000, 3000⟩, ⟨none, 3500⟩]
}

def kazakhstan : CountryModel := {
  iso3 := "KAZ", nameEn := "Kazakhstan"
  statutorySource := "Code of the Republic of Kazakhstan on Taxes Art. 320 (10% Flat PIT)"
  eu27 := false, oecd := false
  empSsBps := 1200, erSsBps := 1150, ssCapEur := 25000
  vatBps := 1200, citBps := 2000, cgtBps := 1000
  pit := [⟨none, 1000⟩]
}

def uruguay : CountryModel := {
  iso3 := "URY", nameEn := "Uruguay"
  statutorySource := "Texto Ordenado 1996 Título 7 (IRPF — Ley 18.083) & BPS"
  eu27 := false, oecd := false
  empSsBps := 1950, erSsBps := 1260, ssCapEur := 65000
  vatBps := 2200, citBps := 2500, cgtBps := 1200
  pit := [⟨some 11500, 0⟩, ⟨some 16500, 1000⟩, ⟨some 25000, 1500⟩, ⟨some 49000, 2400⟩, ⟨some 82000, 2700⟩, ⟨some 123000, 3100⟩, ⟨none, 3600⟩]
}

def peru : CountryModel := {
  iso3 := "PER", nameEn := "Peru"
  statutorySource := "TUO Ley del Impuesto a la Renta (D.S. 179-2004-EF Art. 53)"
  eu27 := false, oecd := false
  empSsBps := 1300, erSsBps := 900, ssCapEur := 0
  vatBps := 1800, citBps := 2950, cgtBps := 500
  pit := [⟨some 9000, 0⟩, ⟨some 15500, 800⟩, ⟨some 35000, 1400⟩, ⟨some 54000, 1700⟩, ⟨some 67000, 2000⟩, ⟨none, 3000⟩]
}

def panama : CountryModel := {
  iso3 := "PAN", nameEn := "Panama"
  statutorySource := "Código Fiscal de Panamá Art. 700 (Territorial System) & CSS"
  eu27 := false, oecd := false
  empSsBps := 1100, erSsBps := 1350, ssCapEur := 0
  vatBps := 700, citBps := 2500, cgtBps := 1000
  pit := [⟨some 10200, 0⟩, ⟨some 46500, 1500⟩, ⟨none, 2500⟩]
}

def egypt : CountryModel := {
  iso3 := "EGY", nameEn := "Egypt"
  statutorySource := "Income Tax Law No. 91/2005 (as amended by Law 7/2024 Art. 8)"
  eu27 := false, oecd := false
  empSsBps := 1100, erSsBps := 1875, ssCapEur := 3600
  vatBps := 1400, citBps := 2250, cgtBps := 1000
  pit := [⟨some 1200, 0⟩, ⟨some 3000, 1500⟩, ⟨some 8000, 2000⟩, ⟨some 23000, 2500⟩, ⟨none, 2750⟩]
}

def tunisia : CountryModel := {
  iso3 := "TUN", nameEn := "Tunisia"
  statutorySource := "Code de l'IRPP et de l'IS Art. 44 (Loi de Finances 2025)"
  eu27 := false, oecd := false
  empSsBps := 918, erSsBps := 1657, ssCapEur := 0
  vatBps := 1900, citBps := 2000, cgtBps := 1000
  pit := [⟨some 1500, 0⟩, ⟨some 6000, 2600⟩, ⟨some 9000, 2800⟩, ⟨some 12000, 3200⟩, ⟨some 15000, 3500⟩, ⟨none, 4000⟩]
}

def algeria : CountryModel := {
  iso3 := "DZA", nameEn := "Algeria"
  statutorySource := "Code des Impôts Directs et Taxes Assimilées Art. 104 (IRG) & CNAS"
  eu27 := false, oecd := false
  empSsBps := 900, erSsBps := 2600, ssCapEur := 0
  vatBps := 1900, citBps := 2600, cgtBps := 1500
  pit := [⟨some 2200, 0⟩, ⟨some 5000, 2300⟩, ⟨some 10000, 2700⟩, ⟨some 19000, 3000⟩, ⟨some 36000, 3300⟩, ⟨none, 3500⟩]
}

def nigeria : CountryModel := {
  iso3 := "NGA", nameEn := "Nigeria"
  statutorySource := "Personal Income Tax Act (PITA Cap. P8 6th Schedule) & PenCom"
  eu27 := false, oecd := false
  empSsBps := 800, erSsBps := 1000, ssCapEur := 0
  vatBps := 750, citBps := 3000, cgtBps := 1000
  pit := [⟨some 1200, 700⟩, ⟨some 2500, 1100⟩, ⟨some 5000, 1500⟩, ⟨some 8000, 1900⟩, ⟨some 16000, 2100⟩, ⟨none, 2400⟩]
}

def kenya : CountryModel := {
  iso3 := "KEN", nameEn := "Kenya"
  statutorySource := "Income Tax Act (Cap. 470 3rd Schedule — Finance Act 2023/2024)"
  eu27 := false, oecd := false
  empSsBps := 600, erSsBps := 600, ssCapEur := 18000
  vatBps := 1600, citBps := 3000, cgtBps := 1500
  pit := [⟨some 2200, 1000⟩, ⟨some 3000, 2500⟩, ⟨some 46000, 3000⟩, ⟨some 74000, 3250⟩, ⟨none, 3500⟩]
}

def georgia : CountryModel := {
  iso3 := "GEO", nameEn := "Georgia"
  statutorySource := "Tax Code of Georgia Art. 81 (20% Flat PIT · 1% Small Business · 0% Retained CIT)"
  eu27 := false, oecd := false
  empSsBps := 200, erSsBps := 200, ssCapEur := 0
  vatBps := 1800, citBps := 1500, cgtBps := 500
  pit := [⟨none, 2000⟩]
}

def moldova : CountryModel := {
  iso3 := "MDA", nameEn := "Moldova"
  statutorySource := "Fiscal Code of Moldova Art. 15 (12% Flat PIT & CIT)"
  eu27 := false, oecd := false
  empSsBps := 900, erSsBps := 2400, ssCapEur := 0
  vatBps := 2000, citBps := 1200, cgtBps := 1200
  pit := [⟨none, 1200⟩]
}

def montenegro : CountryModel := {
  iso3 := "MNE", nameEn := "Montenegro"
  statutorySource := "Law on Personal Income Tax (Europe Now 2 Reform — 0/9/15% PIT)"
  eu27 := false, oecd := false
  empSsBps := 1000, erSsBps := 0, ssCapEur := 0
  vatBps := 2100, citBps := 1500, cgtBps := 1500
  pit := [⟨some 8400, 0⟩, ⟨some 12000, 900⟩, ⟨none, 1500⟩]
}

def northMacedonia : CountryModel := {
  iso3 := "MKD", nameEn := "North Macedonia"
  statutorySource := "Law on Personal Income Tax (Official Gazette 241/18 — 10% Flat PIT & CIT)"
  eu27 := false, oecd := false
  empSsBps := 2800, erSsBps := 0, ssCapEur := 72000
  vatBps := 1800, citBps := 1000, cgtBps := 1000
  pit := [⟨none, 1000⟩]
}

def albania : CountryModel := {
  iso3 := "ALB", nameEn := "Albania"
  statutorySource := "Law No. 29/2023 on Income Tax (0/13/23% PIT)"
  eu27 := false, oecd := false
  empSsBps := 1120, erSsBps := 1670, ssCapEur := 22000
  vatBps := 2000, citBps := 1500, cgtBps := 1500
  pit := [⟨some 6000, 0⟩, ⟨some 20000, 1300⟩, ⟨none, 2300⟩]
}

def bosnia : CountryModel := {
  iso3 := "BIH", nameEn := "Bosnia and Herzegovina"
  statutorySource := "Law on Personal Income Tax (FBiH/RS — 10% Flat PIT & CIT)"
  eu27 := false, oecd := false
  empSsBps := 3100, erSsBps := 1050, ssCapEur := 0
  vatBps := 1700, citBps := 1000, cgtBps := 1000
  pit := [⟨some 1800, 0⟩, ⟨none, 1000⟩]
}

def armenia : CountryModel := {
  iso3 := "ARM", nameEn := "Armenia"
  statutorySource := "Tax Code of Armenia Art. 150 (20% Flat PIT)"
  eu27 := false, oecd := false
  empSsBps := 500, erSsBps := 0, ssCapEur := 28000
  vatBps := 2000, citBps := 1800, cgtBps := 1000
  pit := [⟨none, 2000⟩]
}

def azerbaijan : CountryModel := {
  iso3 := "AZE", nameEn := "Azerbaijan"
  statutorySource := "Tax Code of Azerbaijan Art. 101 (14% / 25% PIT)"
  eu27 := false, oecd := false
  empSsBps := 1000, erSsBps := 1500, ssCapEur := 0
  vatBps := 1800, citBps := 2000, cgtBps := 1400
  pit := [⟨some 50000, 1400⟩, ⟨none, 2500⟩]
}

def belarus : CountryModel := {
  iso3 := "BLR", nameEn := "Belarus"
  statutorySource := "Tax Code of Belarus Art. 214 (13% / 25% PIT)"
  eu27 := false, oecd := false
  empSsBps := 100, erSsBps := 3400, ssCapEur := 42000
  vatBps := 2000, citBps := 2000, cgtBps := 1300
  pit := [⟨some 60000, 1300⟩, ⟨none, 2500⟩]
}

def mauritius : CountryModel := {
  iso3 := "MUS", nameEn := "Mauritius"
  statutorySource := "Income Tax Act 1995 (0% CGT & 0% Estate · 15% CIT)"
  eu27 := false, oecd := false
  empSsBps := 300, erSsBps := 600, ssCapEur := 0
  vatBps := 1500, citBps := 1500, cgtBps := 0
  pit := [⟨some 8000, 0⟩, ⟨some 12000, 1000⟩, ⟨some 18000, 1200⟩, ⟨some 40000, 1500⟩, ⟨none, 2000⟩]
}

def jordan : CountryModel := {
  iso3 := "JOR", nameEn := "Jordan"
  statutorySource := "Income Tax Law No. 34/2014 (as amended Law 38/2018)"
  eu27 := false, oecd := false
  empSsBps := 750, erSsBps := 1425, ssCapEur := 52000
  vatBps := 1600, citBps := 2000, cgtBps := 0
  pit := [⟨some 12000, 0⟩, ⟨some 18500, 500⟩, ⟨some 25000, 1000⟩, ⟨some 31500, 1500⟩, ⟨some 38000, 2000⟩, ⟨some 130000, 2500⟩, ⟨none, 3000⟩]
}

def pakistan : CountryModel := {
  iso3 := "PAK", nameEn := "Pakistan"
  statutorySource := "Income Tax Ordinance 2001 (Finance Act 2024–25 1st Schedule)"
  eu27 := false, oecd := false
  empSsBps := 100, erSsBps := 500, ssCapEur := 3000
  vatBps := 1800, citBps := 2900, cgtBps := 1500
  pit := [⟨some 2000, 0⟩, ⟨some 4000, 500⟩, ⟨some 7500, 1500⟩, ⟨some 11000, 2500⟩, ⟨some 14000, 3000⟩, ⟨none, 3500⟩]
}

def bangladesh : CountryModel := {
  iso3 := "BGD", nameEn := "Bangladesh"
  statutorySource := "Income Tax Act 2023 (Finance Act 2024 — 0% Payroll · 5%–30% PIT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 0, ssCapEur := 0
  vatBps := 1500, citBps := 2750, cgtBps := 1500
  pit := [⟨some 2800, 0⟩, ⟨some 3600, 500⟩, ⟨some 6800, 1000⟩, ⟨some 10800, 1500⟩, ⟨some 15000, 2000⟩, ⟨some 30000, 2500⟩, ⟨none, 3000⟩]
}

def sriLanka : CountryModel := {
  iso3 := "LKA", nameEn := "Sri Lanka"
  statutorySource := "Inland Revenue Act No. 24/2017 (Amendment 45/2022 — 6%–36% PIT)"
  eu27 := false, oecd := false
  empSsBps := 800, erSsBps := 1500, ssCapEur := 0
  vatBps := 1800, citBps := 3000, cgtBps := 1000
  pit := [⟨some 5500, 0⟩, ⟨some 8500, 600⟩, ⟨some 11500, 1200⟩, ⟨some 14500, 1800⟩, ⟨some 17500, 2400⟩, ⟨some 20500, 3000⟩, ⟨none, 3600⟩]
}

def dominicanRepublic : CountryModel := {
  iso3 := "DOM", nameEn := "Dominican Republic"
  statutorySource := "Código Tributario Ley 11-92 Art. 296 (15%–25% PIT)"
  eu27 := false, oecd := false
  empSsBps := 591, erSsBps := 1520, ssCapEur := 36000
  vatBps := 1800, citBps := 2700, cgtBps := 2700
  pit := [⟨some 6800, 0⟩, ⟨some 10200, 1500⟩, ⟨some 14200, 2000⟩, ⟨none, 2500⟩]
}

def ecuador : CountryModel := {
  iso3 := "ECU", nameEn := "Ecuador"
  statutorySource := "Ley de Régimen Tributario Interno Art. 36 (LORTI — 5%–37% PIT)"
  eu27 := false, oecd := false
  empSsBps := 945, erSsBps := 1215, ssCapEur := 0
  vatBps := 1500, citBps := 2500, cgtBps := 1000
  pit := [⟨some 11000, 0⟩, ⟨some 14000, 500⟩, ⟨some 18000, 1000⟩, ⟨some 24000, 1500⟩, ⟨some 32000, 2000⟩, ⟨some 48000, 2500⟩, ⟨some 75000, 3000⟩, ⟨some 100000, 3500⟩, ⟨none, 3700⟩]
}

def paraguay : CountryModel := {
  iso3 := "PRY", nameEn := "Paraguay"
  statutorySource := "Ley No. 6380/2019 (Triple-10 System: 10% max PIT · 10% CIT · 10% VAT)"
  eu27 := false, oecd := false
  empSsBps := 900, erSsBps := 1650, ssCapEur := 0
  vatBps := 1000, citBps := 1000, cgtBps := 800
  pit := [⟨some 10000, 0⟩, ⟨some 20000, 800⟩, ⟨some 30000, 900⟩, ⟨none, 1000⟩]
}

def senegal : CountryModel := {
  iso3 := "SEN", nameEn := "Senegal"
  statutorySource := "Code Général des Impôts du Sénégal Art. 173 (IR 20%–43%)"
  eu27 := false, oecd := false
  empSsBps := 560, erSsBps := 1540, ssCapEur := 12000
  vatBps := 1800, citBps := 3000, cgtBps := 1500
  pit := [⟨some 960, 0⟩, ⟨some 2300, 2000⟩, ⟨some 6100, 3000⟩, ⟨some 12200, 3500⟩, ⟨some 20600, 3700⟩, ⟨some 76000, 4000⟩, ⟨none, 4300⟩]
}

def coteDIvoire : CountryModel := {
  iso3 := "CIV", nameEn := "Côte d'Ivoire"
  statutorySource := "Code Général des Impôts Côte d'Ivoire (Réforme ITS 2024)"
  eu27 := false, oecd := false
  empSsBps := 630, erSsBps := 1545, ssCapEur := 50000
  vatBps := 1800, citBps := 2500, cgtBps := 1500
  pit := [⟨some 1350, 0⟩, ⟨some 4400, 1600⟩, ⟨some 14500, 2100⟩, ⟨some 44000, 2400⟩, ⟨some 88000, 2800⟩, ⟨some 145000, 3200⟩, ⟨none, 3600⟩]
}

def ghana : CountryModel := {
  iso3 := "GHA", nameEn := "Ghana"
  statutorySource := "Income Tax Act 2015 (Act 896 1st Schedule — PAYE 5%–35%)"
  eu27 := false, oecd := false
  empSsBps := 550, erSsBps := 1300, ssCapEur := 0
  vatBps := 1500, citBps := 2500, cgtBps := 1500
  pit := [⟨some 450, 0⟩, ⟨some 700, 500⟩, ⟨some 1200, 1000⟩, ⟨some 4000, 1750⟩, ⟨some 18000, 2500⟩, ⟨some 40000, 3000⟩, ⟨none, 3500⟩]
}

def tanzania : CountryModel := {
  iso3 := "TZA", nameEn := "Tanzania"
  statutorySource := "Income Tax Act (Cap. 332 1st Schedule — PAYE 8%–30%)"
  eu27 := false, oecd := false
  empSsBps := 1000, erSsBps := 1000, ssCapEur := 0
  vatBps := 1800, citBps := 3000, cgtBps := 1000
  pit := [⟨some 1200, 0⟩, ⟨some 2400, 800⟩, ⟨some 3500, 2000⟩, ⟨some 4600, 2500⟩, ⟨none, 3000⟩]
}

def ethiopia : CountryModel := {
  iso3 := "ETH", nameEn := "Ethiopia"
  statutorySource := "Federal Income Tax Proclamation No. 979/2016 Art. 11"
  eu27 := false, oecd := false
  empSsBps := 700, erSsBps := 1100, ssCapEur := 0
  vatBps := 1500, citBps := 3000, cgtBps := 1500
  pit := [⟨some 150, 0⟩, ⟨some 400, 1000⟩, ⟨some 800, 1500⟩, ⟨some 1300, 2000⟩, ⟨some 1900, 2500⟩, ⟨some 2700, 3000⟩, ⟨none, 3500⟩]
}

def uzbekistan : CountryModel := {
  iso3 := "UZB", nameEn := "Uzbekistan"
  statutorySource := "Tax Code of Uzbekistan Art. 381 (12% Flat PIT & 12% VAT)"
  eu27 := false, oecd := false
  empSsBps := 0, erSsBps := 1200, ssCapEur := 0
  vatBps := 1200, citBps := 1500, cgtBps := 1200
  pit := [⟨none, 1200⟩]
}

def cambodia : CountryModel := {
  iso3 := "KHM", nameEn := "Cambodia"
  statutorySource := "Law on Taxation (Tax on Salary — 5%–20% PIT & 10% VAT)"
  eu27 := false, oecd := false
  empSsBps := 200, erSsBps := 460, ssCapEur := 3600
  vatBps := 1000, citBps := 2000, cgtBps := 2000
  pit := [⟨some 4200, 0⟩, ⟨some 5600, 500⟩, ⟨some 24000, 1000⟩, ⟨some 35000, 1500⟩, ⟨none, 2000⟩]
}

/-- Split into 2 compact batches so kernel `decide` stays instantaneous on 100 models. -/
def globalNonEUModelsPart1 : List CountryModel := [
  unitedKingdom, switzerland, norway, iceland, unitedStates, canada, japan,
  southKorea, australia, newZealand, singapore, uae, israel, china, india,
  brazil, mexico, morocco, turkey, argentina,
  monaco, andorra, serbia, ukraine, hongKong, saudiArabia, qatar,
  southAfrica, chile, colombia, thailand, vietnam, indonesia,
  costaRica, russia, kuwait, oman, bahrain
]

def globalNonEUModelsPart2 : List CountryModel := [
  malaysia, philippines, kazakhstan, uruguay, peru, panama, egypt, tunisia,
  algeria, nigeria, kenya, georgia, moldova, montenegro, northMacedonia,
  albania, bosnia, armenia, azerbaijan, belarus, mauritius, jordan,
  pakistan, bangladesh, sriLanka, dominicanRepublic, ecuador, paraguay,
  senegal, coteDIvoire, ghana, tanzania, ethiopia, uzbekistan, cambodia
]

/-- Complete list of 73 non-EU European & global economies (27 EU + 73 = 100 total). -/
def globalNonEUModels : List CountryModel :=
  globalNonEUModelsPart1 ++ globalNonEUModelsPart2

private theorem global_part1_well_formed :
    globalNonEUModelsPart1.all CountryModel.isWellFormedBool = true := by decide

private theorem global_part2_well_formed :
    globalNonEUModelsPart2.all CountryModel.isWellFormedBool = true := by decide

theorem global_non_eu_exact_count : globalNonEUModels.length = 73 := by decide

theorem global_non_eu_all_well_formed :
    globalNonEUModels.all CountryModel.isWellFormedBool = true := by
  unfold globalNonEUModels
  rw [List.all_append, global_part1_well_formed, global_part2_well_formed]
  rfl

end ImpotsLean.World.Global
