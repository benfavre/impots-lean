/-
  ImpotsLean.Rules.TVA
  Formalization of French Value Added Tax (Taxe sur la Valeur Ajoutée — TVA)
  directly from live 2026 CGI statutory text:
    - CGI Art. 278 (LEGIARTI000026950057): Standard rate 20.0%
    - CGI Art. 278 bis & 278 quater: Intermediate rate 10.0%
    - CGI Art. 278-0 bis: Reduced rate 5.5%
    - CGI Art. 281 quater–281 nonies: Super-reduced rate 2.1%
    - CGI Art. 296 (LEGIARTI000028419532): DOM (Guadeloupe, Martinique, Réunion)
        8.5% standard, 2.1% reduced, 1.75% / 1.05% special rates
    - CGI Art. 294: Guyane & Mayotte (0% — non-applicable)
    - CGI Art. 297: Corse special rates (10%, 2.1%, 0.9%)
    - CGI Art. 297 A: Margin scheme (TVA sur la marge).

  All monetary values use exact ten-thousandths of a euro (`10,000 = 1 €`, `100 = 1 centime`)
  so rates with 2 decimals (20.00%, 10.00%, 5.50%, 2.10%, 8.50%, 1.75%, 1.05%, 0.90%)
  are exact integers in basis points (`bps`, 1/10,000) with ZERO division!
-/

namespace ImpotsLean.Rules.TVA

inductive TauxTVA where
  | normal20       -- 20.00% (CGI Art. 278)
  | intermediaire10 -- 10.00% (CGI Art. 278 bis / 279)
  | reduit55       --  5.50% (CGI Art. 278-0 bis)
  | superReduit21  --  2.10% (CGI Art. 281 quater)
  | domNormal85    --  8.50% (CGI Art. 296 1° b)
  | domReduit21    --  2.10% (CGI Art. 296 1° a)
  | domSpecial175  --  1.75% (CGI Art. 296 bis a)
  | domSpecial105  --  1.05% (CGI Art. 296 bis b)
  | corse09        --  0.90% (CGI Art. 297 I-1-1°)
  | exonere0       --  0.00% (Guyane/Mayotte Art. 294, exports Art. 262)
  deriving DecidableEq, Repr

/-- Exact statutory TVA rate in basis points (`10,000 = 100%`, `2000 = 20.00%`). -/
def tauxBps : TauxTVA → Nat
  | .normal20        => 2000
  | .intermediaire10 => 1000
  | .reduit55        => 550
  | .superReduit21   => 210
  | .domNormal85     => 850
  | .domReduit21     => 210
  | .domSpecial175   => 175
  | .domSpecial105   => 105
  | .corse09         => 90
  | .exonere0        => 0

/-- Exact TVA amount in ten-thousandths of a euro for a net HT price `htEuros` (euros). -/
def tvaFromHT_TT (t : TauxTVA) (htEuros : Nat) : Nat :=
  htEuros * tauxBps t

/-- Exact TTC amount in ten-thousandths of a euro from HT price `htEuros`. -/
def ttcFromHT_TT (t : TauxTVA) (htEuros : Nat) : Nat :=
  htEuros * (10000 + tauxBps t)

/-- Exact TVA in centimes (floored to nearest centime) from HT price `htEuros`. -/
def tvaFromHTCentimes (t : TauxTVA) (htEuros : Nat) : Nat :=
  tvaFromHT_TT t htEuros / 100

/-- Extract HT in centimes from a TTC amount in centimes (`ttcCents * 10000 / (10000 + bps)`). -/
def htFromTTCCentimes (t : TauxTVA) (ttcCents : Nat) : Nat :=
  (ttcCents * 10000) / (10000 + tauxBps t)

/-- Extract TVA in centimes from a TTC amount in centimes (`ttcCents - htFromTTCCentimes`). -/
def tvaFromTTCCentimes (t : TauxTVA) (ttcCents : Nat) : Nat :=
  ttcCents - htFromTTCCentimes t ttcCents

/-- CGI Art. 297 A Margin-scheme TVA in centimes on `margeTTC = venteTTC - achatTTC` (in centimes). -/
def tvaSurMargeCentimes (t : TauxTVA) (venteTTCCents achatTTCCents : Nat) : Nat :=
  let marge := venteTTCCents - achatTTCCents
  tvaFromTTCCentimes t marge

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem tva_additivity_exact (t : TauxTVA) (ht : Nat) :
    ttcFromHT_TT t ht = ht * 10000 + tvaFromHT_TT t ht := by
  unfold ttcFromHT_TT tvaFromHT_TT
  exact Nat.mul_add ht 10000 (tauxBps t)

theorem tva_monotone_in_ht (t : TauxTVA) (h1 h2 : Nat) (h : h1 ≤ h2) :
    tvaFromHT_TT t h1 ≤ tvaFromHT_TT t h2 := by
  unfold tvaFromHT_TT
  exact Nat.mul_le_mul_right (tauxBps t) h

theorem tva_exonere_always_zero (ht : Nat) :
    tvaFromHT_TT .exonere0 ht = 0 := by
  simp [tvaFromHT_TT, tauxBps]

theorem tva_normal_1000_eur_is_200_eur :
    tvaFromHTCentimes .normal20 1000 = 20000 := by decide

theorem tva_ttc_to_ht_exact_roundtrip_1200_eur :
    htFromTTCCentimes .normal20 120000 = 100000 ∧ tvaFromTTCCentimes .normal20 120000 = 20000 := by decide

theorem tva_dom_85_vs_metro_20_savings (ht : Nat) :
    tvaFromHT_TT .domNormal85 ht ≤ tvaFromHT_TT .normal20 ht := by
  simp only [tvaFromHT_TT, tauxBps]
  omega

theorem tva_marge_zero_if_loss (t : TauxTVA) (v a : Nat) (h : v ≤ a) :
    tvaSurMargeCentimes t v a = 0 := by
  unfold tvaSurMargeCentimes tvaFromTTCCentimes htFromTTCCentimes
  have h0 : v - a = 0 := Nat.sub_eq_zero_of_le h
  rw [h0]
  simp

theorem tva_marge_20pct_example :
    tvaSurMargeCentimes .normal20 1200000 1000000 = 33334 := by decide

end ImpotsLean.Rules.TVA
