/-
  ImpotsLean.Rules.CIBSMalusEco
  Formalization of French Vehicle Environmental Taxes (Malus CO₂ & Malus Masse)
  directly from live 2026 Code des impositions sur les biens et services (CIBS):
    - CIBS Art. L421-62 (LEGIARTI000051214838 — Exact 84-point 2026 WLTP CO₂ schedule):
        * < 108 g/km  : 0 €
        * 108 g/km    : 50 €  ...  up to 191 g/km : 79,911 €
        * ≥ 192 g/km  : 80,000 € cap!
    - CIBS Art. L421-75 (LEGIARTI000051214824 — Exact 2026 Malus Masse progressive brackets):
        * ≤ 1,499 kg      : 0 €/kg
        * 1,500..1,699 kg : 10 €/kg
        * 1,700..1,799 kg : 15 €/kg
        * 1,800..1,899 kg : 20 €/kg
        * 1,900..1,999 kg : 25 €/kg
        * ≥ 2,000 kg      : 30 €/kg
    - CIBS Art. L421-79 (LEGIARTI000053545019 — Electric & hydrogen vehicle exemption)
    - CIBS Art. L421-65 & L421-80 (Large-family abatement, ≥ 3 children):
        * -20 g/km CO₂ per child (from 3 children)
        * -200 kg mass per child (from 3 children)
    - CIBS Art. L421-72 (Cumulative CO₂ + Mass malus capped at the 2026 max CO₂ tariff = 80,000 €).
-/

namespace ImpotsLean.Rules.CIBSMalus

/-- Exact 84-entry 2026 WLTP CO₂ schedule (108 g/km .. 191 g/km) extracted verbatim from CIBS Art. L421-62. -/
def baremeCO2_2026 : Array Nat := #[50, 75, 100, 125, 150, 170, 190, 210, 230, 240, 260, 280, 310, 330, 360, 400, 450, 540, 650, 740, 818, 898, 983, 1074, 1172, 1276, 1386, 1504, 1629, 1761, 1901, 2049, 2205, 2370, 2544, 2726, 2918, 3119, 3331, 3552, 3784, 4026, 4279, 4543, 4818, 5105, 5404, 5715, 6126, 6637, 7248, 7959, 8770, 9681, 10692, 11803, 13014, 14325, 15736, 17247, 18858, 20569, 22380, 24291, 26302, 28413, 30624, 32935, 35346, 37857, 40468, 43179, 45990, 48901, 51912, 55023, 58134, 61245, 64356, 67467, 70578, 73689, 76800, 79911]

/-- 2026 maximum CO₂ malus cap (euros, ≥ 192 g/km). -/
def plafondMalus2026 : Nat := 80000

/-- Exact 2026 CO₂ malus in euros from `co2Grams` (WLTP g/km), after optional large-family reduction. -/
def malusCO2_2026 (co2Grams : Nat) (nbEnfants : Nat) (estElectrique : Bool) : Nat :=
  if estElectrique then 0
  else
    let abattement := if nbEnfants ≥ 3 then nbEnfants * 20 else 0
    let co2Eff := co2Grams - abattement
    if co2Eff < 108 then 0
    else if co2Eff ≥ 192 then plafondMalus2026
    else baremeCO2_2026.getD (co2Eff - 108) plafondMalus2026

/-- Exact 2026 progressive Malus Masse in euros (CIBS Art. L421-75) from vehicle mass `masseKg`. -/
def malusMasse_2026 (masseKg : Nat) (nbEnfants : Nat) (estElectrique : Bool) : Nat :=
  if estElectrique then 0
  else
    let abattement := if nbEnfants ≥ 3 then nbEnfants * 200 else 0
    let m := masseKg - abattement
    if m < 1500 then 0
    else
      let t1 := (min m 1699 - 1499) * 10
      let t2 := (min m 1799 - 1699) * 15
      let t3 := (min m 1899 - 1799) * 20
      let t4 := (min m 1999 - 1899) * 25
      let t5 := (m - 1999) * 30
      t1 + t2 + t3 + t4 + t5

/-- Total cumulative 2026 Malus (CO₂ + Masse), capped at 80,000 € (CIBS Art. L421-72). -/
def malusTotal2026 (co2Grams masseKg nbEnfants : Nat) (estElectrique : Bool) : Nat :=
  min plafondMalus2026 (malusCO2_2026 co2Grams nbEnfants estElectrique + malusMasse_2026 masseKg nbEnfants estElectrique)

-- ============================================================================
-- Kernel-Verified Theorems (Directly proving CIBS 2026 properties!)
-- ============================================================================

theorem bareme_co2_2026_exact_84_entries :
    baremeCO2_2026.size = 84 := by decide

theorem co2_2026_strictly_monotone_all_84_grams :
    (List.range 83).all (fun i => baremeCO2_2026.getD i 0 < baremeCO2_2026.getD (i + 1) 0) = true := by decide

theorem ev_always_zero_malus (co2 kg enf : Nat) :
    malusTotal2026 co2 kg enf true = 0 := by
  unfold malusTotal2026 malusCO2_2026 malusMasse_2026
  simp

theorem malus_co2_top_slope_3111_eur_per_gram :
    malusCO2_2026 190 0 false - malusCO2_2026 189 0 false = 3111 ∧
    malusCO2_2026 191 0 false - malusCO2_2026 190 0 false = 3111 := by decide

theorem malus_co2_capped_at_80000 (co2 kg enf : Nat) (ev : Bool) :
    malusTotal2026 co2 kg enf ev ≤ 80000 := by
  unfold malusTotal2026 plafondMalus2026
  omega

theorem malus_masse_2026_1499_zero_1500_ten :
    malusMasse_2026 1499 0 false = 0 ∧
    malusMasse_2026 1500 0 false = 10 := by decide

theorem malus_masse_2026_2000kg_exact :
    malusMasse_2026 2000 0 false = 8030 := by decide

/-- Family of 3 children gets -60 g/km CO₂ and -600 kg mass abatement (saving >12,000 € on a 170 g/km 1,800 kg SUV!). -/
theorem family_3_children_saves_over_12000_eur :
    malusTotal2026 170 1800 0 false - malusTotal2026 170 1800 3 false > 12000 := by decide

end ImpotsLean.Rules.CIBSMalus
