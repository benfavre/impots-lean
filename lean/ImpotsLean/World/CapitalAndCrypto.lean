/-
  ImpotsLean.World.CapitalAndCrypto
  Formal Lean 4 verification of international equity & crypto capital gains rules
  and holding-period tax cliffs:
    1. France PFU 2026 (CGI Art. 200 A + LFSS 2026): Flat 31.4% regardless of holding period
    2. Germany EStG §23 Crypto Spekulationsfrist: 0% after 365 days (> 1 yr) vs up to 45% before!
    3. Luxembourg LIR Art. 99bis Equity/Crypto Speculation Window: 0% after 6 months!
    4. Netherlands Wet IB 2001 Box 3: Deemed-return wealth tax even on 0 € realized gain!
    5. Zero Private CGT Club (Switzerland, Belgium, Singapore, Hong Kong, UAE, New Zealand)
-/

namespace ImpotsLean.World.CapitalAndCrypto

-- ============================================================================
-- 1. Statutory Capital & Crypto Tax Models (Exact Basis-Point-Euros)
-- ============================================================================

/-- France 2026 PFU (CGI Art. 200 A + LFSS 2026 18.6% PS = 31.4% = 3,140 bps):
    Same rate regardless of holding duration `holdDays`. -/
def frPfuCapitalTaxBps (gainEur : Nat) (_holdDays : Nat) : Nat :=
  gainEur * 3140

/-- Germany Crypto Private Disposal Tax (EStG §23 Abs. 1 Nr. 2, in bps-EUR):
    - Exempt if held > 365 days (`holdDays > 365`) OR total annual gain < €1,000 (`gainEur < 1000`)
    - Otherwise taxed at personal marginal rate (modeled at 42% `4,200 bps` for high earners). -/
def deCryptoTaxBps (gainEur holdDays : Nat) : Nat :=
  if holdDays > 365 then 0
  else if gainEur < 1000 then 0
  else gainEur * 4200

/-- Luxembourg Speculation Gain Tax (LIR Art. 99bis, in bps-EUR):
    - Exempt (`0%`) if held > 6 months (`holdMonths > 6`, non-substantial stake < 10%)
    - Otherwise taxed at marginal IR (up to 42% = `4,200 bps`). -/
def luEquityCryptoTaxBps (gainEur holdMonths : Nat) : Nat :=
  if holdMonths > 6 then 0 else gainEur * 4200

/-- Netherlands Box 3 Notional Yield Tax (Wet IB 2001, 2025/2026, in bps-EUR):
    €57,684 tax-free allowance, 6.04% deemed return (`604 bps`) on investments taxed at 36%
    (`3600 bps`) => effective `217 bps` (2.17%) of excess portfolio value, INDEPENDENT of
    actual realized profit `realizedGainEur`! -/
def nlBox3TaxBps (portfolioEur : Nat) (_realizedGainEur : Nat) : Nat :=
  (portfolioEur - 57684) * 217

/-- Switzerland / Singapore / Hong Kong / UAE private long-term equity & crypto CGT: 0%. -/
def zeroPrivateCgtBps (_gainEur : Nat) : Nat := 0

-- ============================================================================
-- 2. Kernel-Verified Holding-Period Cliffs & Arbitrage Theorems
-- ============================================================================

/-- DISCOVERY THEOREM 1 (Germany EStG §23 — 1-Day Crypto Tax Cliff!):
    For EVERY crypto gain `g : Nat`, holding 366 days instead of 365 days drops German
    tax strictly to 0 €! On a €100,000 gain, selling 1 day too early (Day 365 vs Day 366)
    triggers a **€42,000 tax cliff**! -/
theorem de_crypto_zero_after_1_year (gain holdDays : Nat) (h : holdDays > 365) :
    deCryptoTaxBps gain holdDays = 0 := by
  unfold deCryptoTaxBps
  simp [h]

theorem de_crypto_day365_vs_day366_cliff_42k :
    deCryptoTaxBps 100000 365 / 10000 = 42000 ∧
    deCryptoTaxBps 100000 366 = 0 := by
  decide

/-- Theorem 2 (Germany EStG §23 Freigrenze Cliff at €1,000):
    A €999 short-term crypto gain pays strictly 0 €, whereas a €1,000 gain (+1 €!)
    is taxed from the first euro at €420 — a **+42,000% marginal cliff** on that +1 €! -/
theorem de_crypto_1000_freigrenze_cliff :
    deCryptoTaxBps 999 100 = 0 ∧
    deCryptoTaxBps 1000 100 / 10000 = 420 := by
  decide

/-- Theorem 3 (Luxembourg LIR Art. 99bis — 6-Month Exemption):
    For EVERY capital gain `g : Nat`, holding > 6 months reduces Luxembourg tax to 0 €,
    saving strictly 31.4% (`g * 3140 bps`) compared to France's 2026 PFU! -/
theorem lu_zero_cgt_after_6_months (gain holdMonths : Nat) (h : holdMonths > 6) :
    luEquityCryptoTaxBps gain holdMonths = 0 ∧
    frPfuCapitalTaxBps gain (holdMonths * 30) - luEquityCryptoTaxBps gain holdMonths = gain * 3140 := by
  unfold luEquityCryptoTaxBps frPfuCapitalTaxBps
  simp [h]

/-- DISCOVERY THEOREM 4 (Netherlands Box 3 — Positive Tax on Zero Realized Gain!):
    Even when actual realized profit is strictly 0 € (`realizedGain = 0`), a €500,000
    investment portfolio in the Netherlands owes > €9,500/yr of Box 3 deemed-return tax! -/
theorem nl_box3_taxes_zero_realized_gain :
    nlBox3TaxBps 500000 0 / 10000 > 9500 ∧
    frPfuCapitalTaxBps 0 365 = 0 := by
  decide

/-- Theorem 5 (France PFU 31.4% vs Zero-CGT Hubs at €100,000 Gain):
    On a €100,000 equity/crypto gain, France levies exactly €31,400 (LFSS 2026),
    whereas Switzerland, Singapore, Hong Kong, UAE, and Germany (>1 yr) levy €0. -/
theorem fr_pfu_31400_vs_zero_cgt_at_100k :
    frPfuCapitalTaxBps 100000 730 / 10000 = 31400 ∧
    zeroPrivateCgtBps 100000 = 0 ∧
    deCryptoTaxBps 100000 730 = 0 := by
  decide

end ImpotsLean.World.CapitalAndCrypto
