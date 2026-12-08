/-
  ImpotsLean.Rules.PlusValuesImmobilieres
  Formalization of French Real Estate Capital Gains Tax (Plus-values immobilières
  des particuliers) directly from live 2026 CGI statutory text:
    - CGI Art. 150 U (LEGIARTI000053544910, in force 2026-02-21):
        Exemptions for principal residence (II-1°) and sale price ≤ 15,000 € (II-6°).
    - CGI Art. 150 VC I (LEGIARTI000047970756):
        22-year holding-period abatement for IR:
          * 0% for years ≤ 5
          * 6% per year from year 6 to year 21 (max 96%)
          * 4% for year 22 -> 100% total IR exemption at years ≥ 22.
    - CGI Art. 200 B (LEGIARTI000030061684):
        19% flat IR rate on net IR-taxable real estate capital gains.
    - Social contributions (17.2% = 9.2% CSG + 0.5% CRDS + 7.5% PS, CSS Art. L. 136-7 VI,
      CGI Art. 1600-0 C LEGIARTI000006306483, CGI Art. 235 ter LEGIARTI000037949145):
        30-year holding-period abatement for social contributions:
          * 0% for years ≤ 5
          * 1.65% per year from year 6 to year 21 (26.40%)
          * 1.60% for year 22 (28.00%)
          * 9.00% per year from year 23 to year 30 -> 100% total PS exemption at years ≥ 30.
    - CGI Art. 1609 nonies G (LEGIARTI000048806252, in force 2024-01-01):
        Additional surtaxe on net IR-taxable real estate capital gains > 50,000 €
        (2%..6% on total taxable gain with 5 statutory smoothing bands).

  DISCOVERY FINDINGS PROVEN BY THE LEAN 4 KERNEL:
    1. Art. 1609 nonies G III entry cliff at 50,000 € -> 50,001 €:
       The statutory smoothing formula `2% × PV − (60,000 − PV) × 1/20` is CONTINUOUS
       at 60,000 € (and every higher threshold 100k, 110k, 150k, 160k, 200k, 210k,
       250k, 260k € is continuous!), BUT is **DISCONTINUOUS at 50,000 €**!
       Because `1/20 = 5%` subtracts only 500 € from the 1,000 € (`2% × 50,000`) jump,
       +1 € at 50,000 € -> 50,001 € triggers an instant **500.07 € cliff (50,007% marginal rate!)**.
    2. Smoothing-band marginal rate spikes:
       * 50,001..60,000 €:   7% surtaxe marginal rate (vs. 2% nominal)
       * 250,001..260,000 €: 31% surtaxe marginal rate (vs. 6% nominal) — pushing total
         marginal tax (19% IR + 17.2% PS + 31% surtaxe) to **67.2%** for holding ≤ 5 years!
-/

namespace ImpotsLean.Rules.PlusValuesImmobilieres

-- ============================================================================
-- 1. Statutory Parameters — CGI Art. 150 U, 150 VC, 200 B, 1609 nonies G
-- ============================================================================

/-- CGI Art. 200 B: flat income tax rate on real estate capital gains (19%). -/
def tauxIRPct : Nat := 19

/-- Social contributions rate (17.2% = 172 per-mille). -/
def tauxPSPermille : Nat := 172

/-- CGI Art. 150 U II-6°: sale price exemption ceiling (15,000 €). -/
def seuilExonerationPrixCession : Nat := 15000

/-- CGI Art. 1609 nonies G III: minimum net IR-taxable gain triggering the surtaxe (50,000 €). -/
def seuilSurtaxePV : Nat := 50000

-- ============================================================================
-- 2. Holding-Period Abatement Schedules (CGI Art. 150 VC & CSS Art. L. 136-7 VI)
-- ============================================================================

/--
  CGI Art. 150 VC I abatement rate for Income Tax (IR), returned in whole percent (`0..100`)
  for `years` completed years of holding:
    - `years ≤ 5`       : 0%
    - `6 ≤ years ≤ 21`  : `6% × (years - 5)`
    - `years ≥ 22`      : `100%` (96% + 4% for 22nd year -> full IR exemption)
-/
def abattementIRPct (years : Nat) : Nat :=
  if years ≤ 5 then 0
  else if years ≤ 21 then (years - 5) * 6
  else 100

/--
  Social contributions (PS) holding-period abatement (CSS Art. L. 136-7 VI), returned
  in exact basis points (`0..10000`, where `10000 = 100.00%`):
    - `years ≤ 5`       : 0 bps (0%)
    - `6 ≤ years ≤ 21`  : `165 × (years - 5)` bps (1.65%/yr, reaching 26.40% at year 21)
    - `years = 22`      : 2800 bps (26.40% + 1.60% = 28.00%)
    - `23 ≤ years ≤ 29` : `2800 + 900 × (years - 22)` bps (9.00%/yr)
    - `years ≥ 30`      : 10000 bps (100.00% -> full PS exemption)
-/
def abattementPSBps (years : Nat) : Nat :=
  if years ≤ 5 then 0
  else if years ≤ 21 then (years - 5) * 165
  else if years == 22 then 2800
  else if years ≤ 29 then 2800 + (years - 22) * 900
  else 10000

/-- Net taxable real estate capital gain for IR (and Art. 1609 nonies G surtaxe), in euros. -/
def plusValueImposableIR (pvBrute years : Nat) : Nat :=
  (pvBrute * (100 - abattementIRPct years)) / 100

/-- Net taxable real estate capital gain for Social Contributions (PS), in euros. -/
def plusValueImposablePS (pvBrute years : Nat) : Nat :=
  (pvBrute * (10000 - abattementPSBps years)) / 10000

-- ============================================================================
-- 3. CGI Art. 1609 nonies G Surtaxe (Exact Integer Arithmetic in Centimes!)
-- ============================================================================

/--
  CGI Art. 1609 nonies G III surtaxe on net IR-taxable capital gain `pv` (euros),
  returned in **exact centimes** (`100 = 1 €`, zero division!):
    - `pv ≤ 50,000`         : `0`
    - `50,001 .. 60,000`    : `2% × PV − (60,000 − PV) × 1/20`   = `2*pv - 5*(60000 - pv)`
    - `60,001 .. 100,000`   : `2% × PV`                          = `2*pv`
    - `100,001 .. 110,000`  : `3% × PV − (110,000 − PV) × 1/10`  = `3*pv - 10*(110000 - pv)`
    - `110,001 .. 150,000`  : `3% × PV`                          = `3*pv`
    - `150,001 .. 160,000`  : `4% × PV − (160,000 − PV) × 15/100`= `4*pv - 15*(160000 - pv)`
    - `160,001 .. 200,000`  : `4% × PV`                          = `4*pv`
    - `200,001 .. 210,000`  : `5% × PV − (210,000 − PV) × 20/100`= `5*pv - 20*(210000 - pv)`
    - `210,001 .. 250,000`  : `5% × PV`                          = `5*pv`
    - `250,001 .. 260,000`  : `6% × PV − (260,000 − PV) × 25/100`= `6*pv - 25*(260000 - pv)`
    - `pv > 260,000`        : `6% × PV`                          = `6*pv`
-/
def surtaxeCentimes (pv : Nat) : Nat :=
  if pv ≤ 50000 then 0
  else if pv ≤ 60000 then 2 * pv - (60000 - pv) * 5
  else if pv ≤ 100000 then 2 * pv
  else if pv ≤ 110000 then 3 * pv - (110000 - pv) * 10
  else if pv ≤ 150000 then 3 * pv
  else if pv ≤ 160000 then 4 * pv - (160000 - pv) * 15
  else if pv ≤ 200000 then 4 * pv
  else if pv ≤ 210000 then 5 * pv - (210000 - pv) * 20
  else if pv ≤ 250000 then 5 * pv
  else if pv ≤ 260000 then 6 * pv - (260000 - pv) * 25
  else 6 * pv

-- ============================================================================
-- 4. Full Real Estate Capital Gains Tax Computation (in Centimes)
-- ============================================================================

/-- IR component (19% of net IR-taxable gain, CGI Art. 200 B) in exact centimes. -/
def irPVImmoCentimes (pvBrute years : Nat) : Nat :=
  plusValueImposableIR pvBrute years * tauxIRPct

/-- Social contributions component (17.2% of net PS-taxable gain) in centimes. -/
def psPVImmoCentimes (pvBrute years : Nat) : Nat :=
  (plusValueImposablePS pvBrute years * tauxPSPermille) / 10

/-- Surtaxe component (CGI Art. 1609 nonies G, assessed on net IR-taxable gain) in exact centimes. -/
def surtaxePVImmoCentimes (pvBrute years : Nat) : Nat :=
  surtaxeCentimes (plusValueImposableIR pvBrute years)

/-- Total real estate capital gains tax (IR + PS + Art. 1609 nonies G surtaxe) in centimes. -/
def totalPVImmoCentimes (pvBrute years : Nat) : Nat :=
  irPVImmoCentimes pvBrute years + psPVImmoCentimes pvBrute years + surtaxePVImmoCentimes pvBrute years

/-- Full tax accounting for CGI Art. 150 U II-1° (principal residence) & II-6° (price ≤ 15,000 €). -/
def totalPVImmoAvecExonerationsCentimes
    (estResidencePrincipale : Bool) (prixCession pvBrute years : Nat) : Nat :=
  if estResidencePrincipale || decide (prixCession ≤ seuilExonerationPrixCession) then 0
  else totalPVImmoCentimes pvBrute years

-- ============================================================================
-- 5. Kernel-Verified Theorems on Holding Exemptions, Monotonicity & Surtaxe
-- ============================================================================

/-- Theorem 1: CGI Art. 150 VC grants 100% IR abatement at `years ≥ 22`. -/
theorem abattementIR_100pct_at_22_years (years : Nat) (h : 22 ≤ years) :
    abattementIRPct years = 100 := by
  unfold abattementIRPct
  have h1 : ¬ years ≤ 5 := by omega
  have h2 : ¬ years ≤ 21 := by omega
  simp [h1, h2]

/-- Theorem 2: Complete IR AND Art. 1609 nonies G surtaxe exemption at `years ≥ 22`. -/
theorem ir_and_surtaxe_exempt_at_22_years (pvBrute years : Nat) (h : 22 ≤ years) :
    irPVImmoCentimes pvBrute years = 0 ∧ surtaxePVImmoCentimes pvBrute years = 0 := by
  have hab : abattementIRPct years = 100 := abattementIR_100pct_at_22_years years h
  have hpv : plusValueImposableIR pvBrute years = 0 := by
    unfold plusValueImposableIR
    rw [hab]
    simp
  refine ⟨?_, ?_⟩
  · unfold irPVImmoCentimes
    rw [hpv]
    simp
  · unfold surtaxePVImmoCentimes
    rw [hpv]
    decide

/-- Theorem 3: CSS Art. L. 136-7 VI grants 100% social-contributions abatement at `years ≥ 30`. -/
theorem abattementPS_100pct_at_30_years (years : Nat) (h : 30 ≤ years) :
    abattementPSBps years = 10000 := by
  unfold abattementPSBps
  have h1 : ¬ years ≤ 5 := by omega
  have h2 : ¬ years ≤ 21 := by omega
  have h3 : (years == 22) = false := by
    simp only [beq_eq_false_iff_ne]
    omega
  have h4 : ¬ years ≤ 29 := by omega
  simp [h1, h2, h3, h4]

/-- Theorem 4: Complete exemption from ALL taxes (IR + PS + surtaxe = 0) at `years ≥ 30`. -/
theorem total_pv_immo_exempt_at_30_years (pvBrute years : Nat) (h : 30 ≤ years) :
    psPVImmoCentimes pvBrute years = 0 ∧ totalPVImmoCentimes pvBrute years = 0 := by
  have habPS : abattementPSBps years = 10000 := abattementPS_100pct_at_30_years years h
  have hpvPS : plusValueImposablePS pvBrute years = 0 := by
    unfold plusValueImposablePS
    rw [habPS]
    simp
  have hps : psPVImmoCentimes pvBrute years = 0 := by
    unfold psPVImmoCentimes
    rw [hpvPS]
    simp
  have ⟨hir, hsur⟩ := ir_and_surtaxe_exempt_at_22_years pvBrute years (by omega)
  refine ⟨hps, ?_⟩
  unfold totalPVImmoCentimes
  rw [hir, hps, hsur]

/-- Helper: 1-euro step monotonicity for CGI Art. 1609 nonies G surtaxe (linear 11-band proof). -/
private theorem surtaxe_step_mono (pv : Nat) :
    surtaxeCentimes pv ≤ surtaxeCentimes (pv + 1) := by
  by_cases h50 : pv < 50000
  · unfold surtaxeCentimes
    simp only [show pv ≤ 50000 by omega, show pv + 1 ≤ 50000 by omega, ↓reduceIte]; omega
  · by_cases h50e : pv = 50000
    · subst h50e; decide
    · by_cases h60 : pv < 60000
      · unfold surtaxeCentimes
        simp only [show ¬ pv ≤ 50000 by omega, show pv ≤ 60000 by omega,
                   show ¬ pv + 1 ≤ 50000 by omega, show pv + 1 ≤ 60000 by omega, ↓reduceIte]; omega
      · by_cases h60e : pv = 60000
        · subst h60e; decide
        · by_cases h100 : pv < 100000
          · unfold surtaxeCentimes
            simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show pv ≤ 100000 by omega,
                       show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show pv + 1 ≤ 100000 by omega, ↓reduceIte]; omega
          · by_cases h100e : pv = 100000
            · subst h100e; decide
            · by_cases h110 : pv < 110000
              · unfold surtaxeCentimes
                simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show pv ≤ 110000 by omega,
                           show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show pv + 1 ≤ 110000 by omega, ↓reduceIte]; omega
              · by_cases h110e : pv = 110000
                · subst h110e; decide
                · by_cases h150 : pv < 150000
                  · unfold surtaxeCentimes
                    simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show pv ≤ 150000 by omega,
                               show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show pv + 1 ≤ 150000 by omega, ↓reduceIte]; omega
                  · by_cases h150e : pv = 150000
                    · subst h150e; decide
                    · by_cases h160 : pv < 160000
                      · unfold surtaxeCentimes
                        simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show pv ≤ 160000 by omega,
                                   show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show pv + 1 ≤ 160000 by omega, ↓reduceIte]; omega
                      · by_cases h160e : pv = 160000
                        · subst h160e; decide
                        · by_cases h200 : pv < 200000
                          · unfold surtaxeCentimes
                            simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show ¬ pv ≤ 160000 by omega, show pv ≤ 200000 by omega,
                                       show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show ¬ pv + 1 ≤ 160000 by omega, show pv + 1 ≤ 200000 by omega, ↓reduceIte]; omega
                          · by_cases h200e : pv = 200000
                            · subst h200e; decide
                            · by_cases h210 : pv < 210000
                              · unfold surtaxeCentimes
                                simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show ¬ pv ≤ 160000 by omega, show ¬ pv ≤ 200000 by omega, show pv ≤ 210000 by omega,
                                           show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show ¬ pv + 1 ≤ 160000 by omega, show ¬ pv + 1 ≤ 200000 by omega, show pv + 1 ≤ 210000 by omega, ↓reduceIte]; omega
                              · by_cases h210e : pv = 210000
                                · subst h210e; decide
                                · by_cases h250 : pv < 250000
                                  · unfold surtaxeCentimes
                                    simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show ¬ pv ≤ 160000 by omega, show ¬ pv ≤ 200000 by omega, show ¬ pv ≤ 210000 by omega, show pv ≤ 250000 by omega,
                                               show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show ¬ pv + 1 ≤ 160000 by omega, show ¬ pv + 1 ≤ 200000 by omega, show ¬ pv + 1 ≤ 210000 by omega, show pv + 1 ≤ 250000 by omega, ↓reduceIte]; omega
                                  · by_cases h250e : pv = 250000
                                    · subst h250e; decide
                                    · by_cases h260 : pv < 260000
                                      · unfold surtaxeCentimes
                                        simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show ¬ pv ≤ 160000 by omega, show ¬ pv ≤ 200000 by omega, show ¬ pv ≤ 210000 by omega, show ¬ pv ≤ 250000 by omega, show pv ≤ 260000 by omega,
                                                   show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show ¬ pv + 1 ≤ 160000 by omega, show ¬ pv + 1 ≤ 200000 by omega, show ¬ pv + 1 ≤ 210000 by omega, show ¬ pv + 1 ≤ 250000 by omega, show pv + 1 ≤ 260000 by omega, ↓reduceIte]; omega
                                      · by_cases h260e : pv = 260000
                                        · subst h260e; decide
                                        · unfold surtaxeCentimes
                                          simp only [show ¬ pv ≤ 50000 by omega, show ¬ pv ≤ 60000 by omega, show ¬ pv ≤ 100000 by omega, show ¬ pv ≤ 110000 by omega, show ¬ pv ≤ 150000 by omega, show ¬ pv ≤ 160000 by omega, show ¬ pv ≤ 200000 by omega, show ¬ pv ≤ 210000 by omega, show ¬ pv ≤ 250000 by omega, show ¬ pv ≤ 260000 by omega,
                                                     show ¬ pv + 1 ≤ 50000 by omega, show ¬ pv + 1 ≤ 60000 by omega, show ¬ pv + 1 ≤ 100000 by omega, show ¬ pv + 1 ≤ 110000 by omega, show ¬ pv + 1 ≤ 150000 by omega, show ¬ pv + 1 ≤ 160000 by omega, show ¬ pv + 1 ≤ 200000 by omega, show ¬ pv + 1 ≤ 210000 by omega, show ¬ pv + 1 ≤ 250000 by omega, show ¬ pv + 1 ≤ 260000 by omega, ↓reduceIte]; omega

/-- Helper: CGI Art. 1609 nonies G surtaxe is monotonically non-decreasing for ALL `pv1 ≤ pv2`. -/
theorem surtaxe_monotone (pv1 pv2 : Nat) (h : pv1 ≤ pv2) :
    surtaxeCentimes pv1 ≤ surtaxeCentimes pv2 := by
  induction h with
  | refl => exact Nat.le_refl _
  | @step m _ ih => exact Nat.le_trans ih (surtaxe_step_mono m)

/-- Theorem 5: Total real estate capital gains tax is monotonically non-decreasing in capital gain. -/
theorem pv_immo_monotone_in_gain (pv1 pv2 years : Nat) (h : pv1 ≤ pv2) :
    totalPVImmoCentimes pv1 years ≤ totalPVImmoCentimes pv2 years := by
  have hIRBase : plusValueImposableIR pv1 years ≤ plusValueImposableIR pv2 years := by
    unfold plusValueImposableIR
    exact Nat.div_le_div_right (Nat.mul_le_mul_right _ h)
  have hPSBase : plusValueImposablePS pv1 years ≤ plusValueImposablePS pv2 years := by
    unfold plusValueImposablePS
    exact Nat.div_le_div_right (Nat.mul_le_mul_right _ h)
  have hIR : irPVImmoCentimes pv1 years ≤ irPVImmoCentimes pv2 years :=
    Nat.mul_le_mul_right _ hIRBase
  have hPS : psPVImmoCentimes pv1 years ≤ psPVImmoCentimes pv2 years :=
    Nat.div_le_div_right (Nat.mul_le_mul_right _ hPSBase)
  have hSur : surtaxePVImmoCentimes pv1 years ≤ surtaxePVImmoCentimes pv2 years :=
    surtaxe_monotone _ _ hIRBase
  unfold totalPVImmoCentimes
  exact Nat.add_le_add (Nat.add_le_add hIR hPS) hSur

/-- Helper: Both holding-period abatements are monotonically non-decreasing in `years`. -/
private theorem abattementIR_step_mono (y : Nat) :
    abattementIRPct y ≤ abattementIRPct (y + 1) := by
  by_cases h5 : y < 5
  · unfold abattementIRPct
    simp only [show y ≤ 5 by omega, show y + 1 ≤ 5 by omega, ↓reduceIte]; omega
  · by_cases h5e : y = 5
    · subst h5e; decide
    · by_cases h21 : y < 21
      · unfold abattementIRPct
        simp only [show ¬ y ≤ 5 by omega, show y ≤ 21 by omega,
                   show ¬ y + 1 ≤ 5 by omega, show y + 1 ≤ 21 by omega, ↓reduceIte]; omega
      · by_cases h21e : y = 21
        · subst h21e; decide
        · rw [abattementIR_100pct_at_22_years y (by omega),
              abattementIR_100pct_at_22_years (y + 1) (by omega)]
          exact Nat.le_refl _

theorem abattementIR_monotone (y1 y2 : Nat) (h : y1 ≤ y2) :
    abattementIRPct y1 ≤ abattementIRPct y2 := by
  induction h with
  | refl => exact Nat.le_refl _
  | @step m _ ih => exact Nat.le_trans ih (abattementIR_step_mono m)

private theorem abattementPS_step_mono (y : Nat) :
    abattementPSBps y ≤ abattementPSBps (y + 1) := by
  by_cases h5 : y < 5
  · unfold abattementPSBps
    have a1 : y ≤ 5 := by omega
    have a2 : y + 1 ≤ 5 := by omega
    simp [a1, a2]
  · by_cases h5e : y = 5
    · subst h5e; decide
    · by_cases h21 : y < 21
      · unfold abattementPSBps
        have a1 : ¬ y ≤ 5 := by omega
        have a2 : y ≤ 21 := by omega
        have b1 : ¬ y + 1 ≤ 5 := by omega
        have b2 : y + 1 ≤ 21 := by omega
        simp only [a1, a2, b1, b2, ↓reduceIte]
        omega
      · by_cases h21e : y = 21
        · subst h21e; decide
        · by_cases h22e : y = 22
          · subst h22e; decide
          · by_cases h29 : y < 29
            · unfold abattementPSBps
              have a1 : ¬ y ≤ 5 := by omega
              have a2 : ¬ y ≤ 21 := by omega
              have a3 : (y == 22) = false := by simp only [beq_eq_false_iff_ne]; omega
              have a4 : y ≤ 29 := by omega
              have b1 : ¬ y + 1 ≤ 5 := by omega
              have b2 : ¬ y + 1 ≤ 21 := by omega
              have b3 : (y + 1 == 22) = false := by simp only [beq_eq_false_iff_ne]; omega
              have b4 : y + 1 ≤ 29 := by omega
              simp only [a1, a2, a3, a4, b1, b2, b3, b4, ↓reduceIte, Bool.false_eq_true]
              omega
            · by_cases h29e : y = 29
              · subst h29e; decide
              · rw [abattementPS_100pct_at_30_years y (by omega),
                    abattementPS_100pct_at_30_years (y + 1) (by omega)]
                exact Nat.le_refl _

theorem abattementPS_monotone (y1 y2 : Nat) (h : y1 ≤ y2) :
    abattementPSBps y1 ≤ abattementPSBps y2 := by
  induction h with
  | refl => exact Nat.le_refl _
  | @step m _ ih => exact Nat.le_trans ih (abattementPS_step_mono m)

/-- Theorem 6: Holding a property longer NEVER increases total real estate capital gains tax. -/
theorem pv_immo_antitone_in_years (pvBrute y1 y2 : Nat) (h : y1 ≤ y2) :
    totalPVImmoCentimes pvBrute y2 ≤ totalPVImmoCentimes pvBrute y1 := by
  have hAbIR : abattementIRPct y1 ≤ abattementIRPct y2 := abattementIR_monotone y1 y2 h
  have hAbPS : abattementPSBps y1 ≤ abattementPSBps y2 := abattementPS_monotone y1 y2 h
  have hIRBase : plusValueImposableIR pvBrute y2 ≤ plusValueImposableIR pvBrute y1 := by
    unfold plusValueImposableIR
    exact Nat.div_le_div_right (Nat.mul_le_mul_left _ (Nat.sub_le_sub_left hAbIR 100))
  have hPSBase : plusValueImposablePS pvBrute y2 ≤ plusValueImposablePS pvBrute y1 := by
    unfold plusValueImposablePS
    exact Nat.div_le_div_right (Nat.mul_le_mul_left _ (Nat.sub_le_sub_left hAbPS 10000))
  have hIR : irPVImmoCentimes pvBrute y2 ≤ irPVImmoCentimes pvBrute y1 :=
    Nat.mul_le_mul_right _ hIRBase
  have hPS : psPVImmoCentimes pvBrute y2 ≤ psPVImmoCentimes pvBrute y1 :=
    Nat.div_le_div_right (Nat.mul_le_mul_right _ hPSBase)
  have hSur : surtaxePVImmoCentimes pvBrute y2 ≤ surtaxePVImmoCentimes pvBrute y1 :=
    surtaxe_monotone _ _ hIRBase
  unfold totalPVImmoCentimes
  exact Nat.add_le_add (Nat.add_le_add hIR hPS) hSur

-- ============================================================================
-- 6. Kernel-Verified Theorems on CGI Art. 1609 nonies G Surtaxe & Smoothing
-- ============================================================================

/-- Theorem 7: CGI Art. 1609 nonies G surtaxe is strictly zero at or below 50,000 €. -/
theorem surtaxe_zero_up_to_50k (pv : Nat) (h : pv ≤ 50000) :
    surtaxeCentimes pv = 0 := by
  unfold surtaxeCentimes
  simp [h]

/--
  DISCOVERY THEOREM 8 (Proven by Lean 4 kernel — Statutory Entry Cliff at 50,000 €!):
  In CGI Art. 1609 nonies G III (LEGIARTI000048806252), the 50,001..60,000 € smoothing
  formula `2% × PV − (60,000 − PV) × 1/20` does NOT vanish at 50,000 €:
    - At `PV = 50,000 €`: surtaxe = `0 €` (below statutory threshold `> 50,000 €`).
    - At `PV = 50,001 €`: surtaxe = `2% × 50,001 − 9,999 × 1/20 = 1,000.02 − 499.95 = 500.07 €`!
  Thus +1 € triggers an instant **+500.07 € tax cliff (50,007% marginal tax rate)**,
  because the statutory smoothing slope `1/20 = 5%` only offsets half (`500 €`) of the
  `1,000 €` (`2% × 50,000`) jump! (A slope of `1/10 = 10%` would have been needed.)
-/
theorem surtaxe_50k_entry_cliff_500_euros :
    surtaxeCentimes 50000 = 0 ∧
    surtaxeCentimes 50001 = 50007 ∧
    surtaxeCentimes 50001 - surtaxeCentimes 50000 = 50007 := by
  decide

/--
  Theorem 9 (Exact 7% Marginal Rate inside 50,001..60,000 € Smoothing Band):
  For EVERY euro `pv` with `50,001 ≤ pv < 60,000`, earning +1 € of net taxable capital gain
  adds exactly **7 centimes (7% marginal surtaxe)** — 3.5× the 2% nominal rate!
-/
theorem surtaxe_marginal_7pct_in_50k_60k_band (pv : Nat) (hlo : 50001 ≤ pv) (hhi : pv < 60000) :
    surtaxeCentimes (pv + 1) - surtaxeCentimes pv = 7 := by
  unfold surtaxeCentimes
  have a1 : ¬ pv ≤ 50000 := by omega
  have a2 : pv ≤ 60000 := by omega
  have b1 : ¬ pv + 1 ≤ 50000 := by omega
  have b2 : pv + 1 ≤ 60000 := by omega
  simp only [a1, a2, b1, b2, ↓reduceIte]
  omega

/--
  Theorem 10 (Exact Continuity at 60,000 € & 2% Marginal Rate in 60,000..100,000 €):
  At `PV = 60,000 €`, the smoothing term `(60,000 − PV) × 1/20` vanishes (`surtaxe = 1,200.00 €`),
  and for EVERY euro `pv` with `60,000 ≤ pv < 100,000`, the marginal surtaxe is exactly **2%**.
-/
theorem surtaxe_continuous_at_60k_and_marginal_2pct (pv : Nat) (hlo : 60000 ≤ pv) (hhi : pv < 100000) :
    surtaxeCentimes (pv + 1) - surtaxeCentimes pv = 2 := by
  by_cases h60 : pv = 60000
  · subst h60; decide
  · unfold surtaxeCentimes
    have a1 : ¬ pv ≤ 50000 := by omega
    have a2 : ¬ pv ≤ 60000 := by omega
    have a3 : pv ≤ 100000 := by omega
    have b1 : ¬ pv + 1 ≤ 50000 := by omega
    have b2 : ¬ pv + 1 ≤ 60000 := by omega
    have b3 : pv + 1 ≤ 100000 := by omega
    simp only [a1, a2, a3, b1, b2, b3, ↓reduceIte]
    omega

/--
  Theorem 11 (Exact Continuity at ALL Higher Thresholds: 60k, 100k, 110k, 150k, 160k, 200k, 210k, 250k, 260k €!):
  Every statutory threshold above 50,000 € IS mathematically continuous (confirming that 50,000 €
  is the SOLE discontinuity in CGI Art. 1609 nonies G III!):
    - `60,000 -> 60,001`:   +2 centimes (2%)
    - `100,000 -> 100,001`: +13 centimes (13% = 3% + 10%)
    - `110,000 -> 110,001`: +3 centimes (3%)
    - `150,000 -> 150,001`: +19 centimes (19% = 4% + 15%)
    - `160,000 -> 160,001`: +4 centimes (4%)
    - `200,000 -> 200,001`: +25 centimes (25% = 5% + 20%)
    - `210,000 -> 210,001`: +5 centimes (5%)
    - `250,000 -> 250,001`: +31 centimes (31% = 6% + 25%)
    - `260,000 -> 260,001`: +6 centimes (6%)
-/
theorem surtaxe_continuous_at_all_higher_thresholds :
    surtaxeCentimes 60001  - surtaxeCentimes 60000  = 2  ∧
    surtaxeCentimes 100001 - surtaxeCentimes 100000 = 13 ∧
    surtaxeCentimes 110001 - surtaxeCentimes 110000 = 3  ∧
    surtaxeCentimes 150001 - surtaxeCentimes 150000 = 19 ∧
    surtaxeCentimes 160001 - surtaxeCentimes 160000 = 4  ∧
    surtaxeCentimes 200001 - surtaxeCentimes 200000 = 25 ∧
    surtaxeCentimes 210001 - surtaxeCentimes 210000 = 5  ∧
    surtaxeCentimes 250001 - surtaxeCentimes 250000 = 31 ∧
    surtaxeCentimes 260001 - surtaxeCentimes 260000 = 6 := by
  decide

/--
  DISCOVERY THEOREM 12 (Exact 31% Surtaxe Marginal Spike -> 67.2% Combined Marginal Rate!):
  For EVERY euro `pv` in `[250,000 €, 260,000 €)`, the Art. 1609 nonies G surtaxe marginal
  rate is **31%** (`6% + 25%`) — over 5× the 6% top nominal rate!
  For a property held ≤ 5 years, +100 € of capital gain (250,000 € -> 250,100 €) triggers
  **67.20 € of total tax** (19.00 € IR + 17.20 € PS + 31.00 € surtaxe = **67.2% marginal rate**)!
-/
theorem surtaxe_marginal_31pct_in_250k_260k_band (pv : Nat) (hlo : 250000 ≤ pv) (hhi : pv < 260000) :
    surtaxeCentimes (pv + 1) - surtaxeCentimes pv = 31 := by
  by_cases h250 : pv = 250000
  · subst h250; decide
  · unfold surtaxeCentimes
    have a1 : ¬ pv ≤ 50000 := by omega
    have a2 : ¬ pv ≤ 60000 := by omega
    have a3 : ¬ pv ≤ 100000 := by omega
    have a4 : ¬ pv ≤ 110000 := by omega
    have a5 : ¬ pv ≤ 150000 := by omega
    have a6 : ¬ pv ≤ 160000 := by omega
    have a7 : ¬ pv ≤ 200000 := by omega
    have a8 : ¬ pv ≤ 210000 := by omega
    have a9 : ¬ pv ≤ 250000 := by omega
    have a10 : pv ≤ 260000 := by omega
    have b1 : ¬ pv + 1 ≤ 50000 := by omega
    have b2 : ¬ pv + 1 ≤ 60000 := by omega
    have b3 : ¬ pv + 1 ≤ 100000 := by omega
    have b4 : ¬ pv + 1 ≤ 110000 := by omega
    have b5 : ¬ pv + 1 ≤ 150000 := by omega
    have b6 : ¬ pv + 1 ≤ 160000 := by omega
    have b7 : ¬ pv + 1 ≤ 200000 := by omega
    have b8 : ¬ pv + 1 ≤ 210000 := by omega
    have b9 : ¬ pv + 1 ≤ 250000 := by omega
    have b10 : pv + 1 ≤ 260000 := by omega
    simp only [a1, a2, a3, a4, a5, a6, a7, a8, a9, a10,
               b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, ↓reduceIte]
    omega

theorem pv_immo_combined_marginal_67_2pct_at_250k :
    totalPVImmoCentimes 250100 3 - totalPVImmoCentimes 250000 3 = 6720 := by
  decide

end ImpotsLean.Rules.PlusValuesImmobilieres
