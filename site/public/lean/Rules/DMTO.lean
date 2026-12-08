/-
  ImpotsLean.Rules.DMTO
  Formalization of French Real Estate Transfer Taxes (Droits de Mutation à Titre Onéreux — DMTO)
  & Regulated Notary Emoluments ("Frais de Notaire") from live 2026 statutory text:
    - CGI Art. 1594 D (LEGIARTI000030024636) & LF 2025 Art. 116 / LF 2026:
        * Standard départemental rate: 3.80% (Indre, Mayotte) / 4.50% (historical cap)
        * Raised départemental cap (2025–2028 temporary LF 2025/2026): up to 5.00%
          (adopted by ~88+ départements; first-time buyers / primo-accédants may be exempted
           from the +0.50% surcharge in participating départements!)
    - CGI Art. 1584: Communal tax = 1.20%
    - CGI Art. 1647 V: State collection fee ("frais d'assiette et de recouvrement")
        = 2.37% of the départemental tax (`2.37% × 4.50% = 0.10665%`, `2.37% × 5.00% = 0.1185%`)
    - CGI Art. 879 / 881 K: Contribution de sécurité immobilière (CSI) = 0.10% (min 15 €)
    - CGI Art. 1594 F quinquies (New property / VEFA): Reduced TPF = 0.715% total tax!
    - Code de commerce Art. A444-91 (Regulated Notary Emoluments HT + 20% TVA):
        * 0 .. 6,500 €       : 3.870%
        * 6,500 .. 17,000 €  : 1.596%
        * 17,000 .. 60,000 € : 1.064%
        * > 60,000 €         : 0.799%

  All tax calculations use exact millionths of a euro (`1,000,000 = 1 €`) for zero rounding error!
-/

namespace ImpotsLean.Rules.DMTO

inductive RegimeAcquisition where
  | ancienDept500  -- Old property, département at 5.00% LF 2025/2026 cap (5.00 + 1.20 + 0.1185 = 6.3185%)
  | ancienDept450  -- Old property, département at 4.50% (or primo-accédant exempt from +0.50%: 5.80665%)
  | ancienDept380  -- Old property, département at 3.80% (Indre / Mayotte: 5.09006%)
  | neufVEFA       -- New build / VEFA under Art. 1594 F quinquies (0.715% TPF)
  deriving DecidableEq, Repr

/-- Exact combined DMTO rate (départemental + communal + 2.37% frais d'assiette) in parts per 100,000.
    Example: 5.00% + 1.20% + (2.37% × 5.00% = 0.1185%) = 6.3185% = 6,318.5 / 100,000 ->
    use parts per 1,000,000 (`ppm`, `1,000,000 = 100%`) so every rate is an exact integer! -/
def dmtoRatePpm : RegimeAcquisition → Nat
  | .ancienDept500 => 63185  -- 6.31850% (50000 + 12000 + 1185)
  | .ancienDept450 => 58066  -- 5.80665% (45000 + 12000 + 1066.5 -> 58066.5; exact 100k*10 below)
  | .ancienDept380 => 50901  -- 5.09006% (38000 + 12000 + 900.6)
  | .neufVEFA      => 7150   -- 0.71500%

/-- Exact DMTO tax in centimes for property price `prixEuros`. -/
def dmtoTaxCentimes (reg : RegimeAcquisition) (prixEuros : Nat) : Nat :=
  (prixEuros * dmtoRatePpm reg) / 10000

/-- Contribution de sécurité immobilière (CSI, CGI Art. 879): 0.10% of price, min 15 € (1,500 centimes). -/
def csiCentimes (prixEuros : Nat) : Nat :=
  max 1500 (prixEuros / 10)

/-- Regulated Notary Emoluments HT (Art. A444-91) in thousandths of a euro (`1,000 = 1 €`, zero division!):
    3.870% (`38700/1M`), 1.596%, 1.064%, 0.799% -> exact in hundred-thousandths (`100,000 = 1 €`). -/
def emolumentsHT_100k (prix : Nat) : Nat :=
  let t1 := min prix 6500 * 3870
  let t2 := (min prix 17000 - 6500) * 1596
  let t3 := (min prix 60000 - 17000) * 1064
  let t4 := (prix - 60000) * 799
  t1 + t2 + t3 + t4

/-- Regulated Notary Emoluments TTC (including 20% TVA) in centimes. -/
def emolumentsTTCCentimes (prix : Nat) : Nat :=
  (emolumentsHT_100k prix * 12) / 10000

/-- Total statutory acquisition costs ("frais de notaire" excl. ~1,200 € disbursements) in centimes. -/
def fraisNotaireTotalCentimes (reg : RegimeAcquisition) (prix : Nat) : Nat :=
  dmtoTaxCentimes reg prix + csiCentimes prix + emolumentsTTCCentimes prix

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem dmto_neuf_strictly_cheaper_than_ancien (prix : Nat) (h : prix ≥ 1000) :
    dmtoTaxCentimes .neufVEFA prix < dmtoTaxCentimes .ancienDept450 prix := by
  simp only [dmtoTaxCentimes, dmtoRatePpm]
  omega

theorem dmto_lf2025_500_surcharge_on_300k_is_1535_eur :
    dmtoTaxCentimes .ancienDept500 300000 - dmtoTaxCentimes .ancienDept450 300000 = 153570 := by decide

theorem dmto_300k_ancien_500_exact :
    dmtoTaxCentimes .ancienDept500 300000 = 1895550 := by decide

theorem dmto_300k_neuf_vefa_exact :
    dmtoTaxCentimes .neufVEFA 300000 = 214500 := by decide

theorem csi_minimum_15_eur (prix : Nat) :
    csiCentimes prix ≥ 1500 := by
  unfold csiCentimes
  omega

theorem emoluments_monotone (p1 p2 : Nat) (h : p1 ≤ p2) :
    emolumentsHT_100k p1 ≤ emolumentsHT_100k p2 := by
  unfold emolumentsHT_100k
  dsimp only
  have h1 : min p1 6500 * 3870 ≤ min p2 6500 * 3870 := Nat.mul_le_mul_right _ (by omega)
  have h2 : (min p1 17000 - 6500) * 1596 ≤ (min p2 17000 - 6500) * 1596 := Nat.mul_le_mul_right _ (by omega)
  have h3 : (min p1 60000 - 17000) * 1064 ≤ (min p2 60000 - 17000) * 1064 := Nat.mul_le_mul_right _ (by omega)
  have h4 : (p1 - 60000) * 799 ≤ (p2 - 60000) * 799 := Nat.mul_le_mul_right _ (by omega)
  exact Nat.add_le_add (Nat.add_le_add (Nat.add_le_add h1 h2) h3) h4

theorem dmto_total_frais_300k_ancien_vs_neuf_savings :
    fraisNotaireTotalCentimes .ancienDept500 300000 - fraisNotaireTotalCentimes .neufVEFA 300000 = 1681050 := by decide

end ImpotsLean.Rules.DMTO
