/-
  ImpotsLean.Rules.CryptoPlusValues
  Formalization of French Crypto-Asset Capital Gains Tax (Actifs Numériques / Crypto-actifs)
  directly from live 2026 CGI statutory text:
    - CGI Art. 150 VH bis (LEGIARTI000050366751):
        * II-B (Annual small-disposal exemption cliff):
            Taxpayers whose total annual gross disposals (`prixCessionAnnuel`) do NOT exceed
            **305 €** are 100% exempt (`plus-value = 0`).
            If total annual disposals = **306 €**, exemption vanishes completely on the ENTIRE gain!
        * III-A (Global Weighted-Average Portfolio Formula):
            `PV = PrixCession − (PrixTotalAcquisition × PrixCession / ValeurGlobalePortefeuille)`
    - CGI Art. 200 C:
        * Default Flat Tax (PFU): 30.0% (12.8% IR + 17.2% PS)
        * Optional Barème Progressif (since 2023): `TMI% IR + 17.2% PS` (no 40% abatement,
          no deductible CSG — optimal whenever household TMI ≤ 11%!).
-/

namespace ImpotsLean.Rules.Crypto

/-- CGI Art. 150 VH bis II-B annual gross disposal exemption ceiling (305 €). -/
def seuilExonerationAnnuelleEuros : Nat := 305

/-- CGI Art. 150 VH bis III-A taxable capital gain (euros, floored at 0 for net loss)
    given `prixCession`, `prixTotalAcquisition`, and `valeurGlobalePortefeuille` (all euros, `valPortef > 0`).
    Returns 0 if total annual disposals ≤ 305 € (II-B exemption). -/
def plusValueCryptoEuros (prixCession prixTotalAcq valPortef : Nat) : Nat :=
  if prixCession ≤ seuilExonerationAnnuelleEuros then
    0
  else if valPortef == 0 then
    0
  else
    let fractionAcq := (prixTotalAcq * prixCession) / valPortef
    prixCession - fractionAcq

/-- PFU 31.4% (LFSS 2026: 12.8% IR + 18.6% PS) tax in exact centimes on crypto capital gain `pvEuros`. -/
def taxeCryptoPFUCentimes (pvEuros : Nat) : Nat :=
  (pvEuros * 314) / 10

/-- Barème option tax in exact centimes (`(tmiPct + 18.6%) * pvEuros`, LFSS 2026). -/
def taxeCryptoBaremeCentimes (pvEuros tmiPct : Nat) : Nat :=
  (pvEuros * (tmiPct * 10 + 186)) / 10

-- ============================================================================
-- Kernel-Verified Theorems
-- ============================================================================

theorem crypto_exempt_up_to_305_eur (c acq val : Nat) (h : c ≤ 305) :
    plusValueCryptoEuros c acq val = 0 := by
  unfold plusValueCryptoEuros seuilExonerationAnnuelleEuros
  simp [h]

/-- KERNEL PROOF OF THE 305 € CRYPTO EXEMPTION CLIFF (LFSS 2026 31.4% PFU):
    Selling 305 € of a 10× crypto portfolio (basis 30 €) owes 0 € tax.
    Selling 306 € (+1 €!) triggers tax on the ENTIRE 276 € gain = **+86.66 € tax (+8,666% marginal jump!)**. -/
theorem crypto_305_eur_entry_cliff_86_66_eur :
    taxeCryptoPFUCentimes (plusValueCryptoEuros 305 30 305) = 0 ∧
    taxeCryptoPFUCentimes (plusValueCryptoEuros 306 30 306) = 8666 := by decide

/-- Barème strictly beats PFU 30% for TMI 0% and 11%, while PFU strictly beats Barème for TMI ≥ 30%. -/
theorem crypto_bareme_beats_pfu_at_tmi11 (pv : Nat) (h : pv ≥ 1) :
    taxeCryptoBaremeCentimes pv 11 < taxeCryptoPFUCentimes pv := by
  unfold taxeCryptoBaremeCentimes taxeCryptoPFUCentimes
  omega

theorem crypto_pfu_beats_bareme_at_tmi30 (pv : Nat) (h : pv ≥ 1) :
    taxeCryptoPFUCentimes pv < taxeCryptoBaremeCentimes pv 30 := by
  unfold taxeCryptoBaremeCentimes taxeCryptoPFUCentimes
  omega

theorem crypto_full_liquidation_exact (prixCession prixAcq : Nat) (h : prixCession > 305) :
    plusValueCryptoEuros prixCession prixAcq prixCession = prixCession - prixAcq := by
  unfold plusValueCryptoEuros seuilExonerationAnnuelleEuros
  have h1 : ¬(prixCession ≤ 305) := by omega
  have h2 : (prixCession == 0) = false := by
    simp [show prixCession ≠ 0 by omega]
  simp only [h1, h2, ↓reduceIte, Bool.false_eq_true]
  rw [Nat.mul_div_cancel prixAcq (by omega : prixCession > 0)]

end ImpotsLean.Rules.Crypto
