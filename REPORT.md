# Formal Verification of French Tax Law in Lean 4 — Complete Findings Report

**Snapshot date:** 2026-12-08  
**Sources:**
- Official DILA / Légifrance `LEGI` open data (via [Tricoteuses](https://git.tricoteuses.fr/codes/), updated through Dec 5, 2026)
- Official DGFiP BOFiP bulk export (`data.economie.gouv.fr/bofip-vigueur`, **9,182 live publications**)
- Official French Senate live PLF 2027 amendments (`senat.fr/amendements/2026-2027/155/`, updated Dec 8, 2026)

**Toolchain:** Lean 4.33.1 (`lake` 5.0.0) — **47 compiled jobs, 109 kernel-verified proofs, 0 errors, 0 warnings**

---

## 1. Corpus Formalized (7 Official French Tax Codes)

- **7,439** articles formalized across CGI (2,405), Annexes I–IV (2,331), LPF (919), and CIBS (1,784)
- **13,063** operative cross-references verified (**12,722** resolved, **341** unresolved active)
- **6,629** historically repealed articles indexed from per-law Git history

---

## 2. Statutory Drafting Errors Discovered in Live 2026 Law

- **11 live Turkish `İ` (U+0130) Unicode typos** (`1609 İ`, `990 İ`, `1383 İ` ×4, `1464 İ`, `1464 İ bis`, `223 İ`, `199 decies İ`) — all 11 resolve to live CGI articles when `İ → I`; 3 enacted in Feb 2026 by `LOI n° 2026-103`.
- **227 Git-proven dangling references to repealed articles** (**208** in operative clauses + **19** in stale `(1) Voir Annexe…` editorial footnotes; **191** inside live `VIGUEUR` articles) — including `CGI:224 → 199 quater B` (LF 2025), `CGI:1668 B → 235 ter ZAA` (deleted July 2026), `CGI:1691 ter → 1664 & 1681 A` (pre-PAS), `CGI:1723 ter → Annexe III 246 & 252`.
- **3 live `VIGUEUR` citations to explicitly `(Abrogé)` subdivisions**: `CGI:1753 → 1736 [II]` (live penalty article!), `CGI:44 quindecies` (amended Feb 2026) & `CGI:239 sexies D → 1465 A [II]`.
- **4 wrong LPF `L.`/`R*` prefixes** (`CGI:1929 quater → L196, L197`, `LPF:L55 → L61 A`, `LPF:L135 P → L211-2`), **1 missing-hyphen typo** (`CGI:199 terdecies-0 C → 199 terdecies 0 A`), and **3 live `VIGUEUR → ABROGE` refs**.
- **984 exact `2027-01-01` temporal cliffs** (**1,126** total concrete cliffs across 284 expiring targets; `CGI:39` alone has 104 callers).

---

## 3. Full BOFiP Corpus Audit (All 9,182 Live DGFiP Doctrine Documents)

- **81,378** explicit tax citations extracted across all **9,182** live BOFiP documents (5,960 active BOI doctrine docs + 412 withdrawn tombstones + 2,810 ACTU notices).
- **622 unique repealed tax articles** still cited in live BOFiP (**444** CGI + 178 LPF/Annexes/CIBS).
- **698 active BOI doctrine documents (`11.71%` of all active BOI pages!)** contain **1,243 unqualified live citations** to repealed tax articles (legally opposable under LPF Art. L. 80 A!).
- **2 live Turkish `İ` (U+0130) typos inside live BOFiP** (`BOI-IF-TFB-10-45` citing `CGI, art. 1382 İ`, and `BOI-TCA-TRC-50` from Aug 2025).
- **7 unqualified live BOFiP citations to dead `(Abrogé)` subdivisions** (`CGI:1736 II` & `1465 A II`).

---

## 4. Layer 2: 8 Formalized 2026 French Tax Domains (78 Kernel Theorems)

| Tax Domain (CGI) | Lean 4 Module | Theorems | Headline Kernel-Verified Findings |
|---|---|---:|---|
| **IR + DOM + CEHR** (`193, 194, 197, 223 sexies`) | `Rules/ImpotSurLeRevenu.lean` | 10 | Monotonicity, `≤ 45%` pure barème, `49%` IR+CEHR top rate, **43.5% décote/30% bracket collision** at `29,579–29,594 €` |
| **IS** (`219, 235 ter ZC`) | `Rules/ImpotSurLesSocietes.lean` | 4 | Max PME saving `4,250 €`, **+4,250 € PME turnover cliff** at `10,000,000 → 10,000,001 €` (`425,000%` MTR) |
| **IFI** (`964, 977`) | `Rules/IFI.lean` | 4 | **+1,250.02 € entry cliff** at `1,300,000 → 1,300,001 €` (`125,002%` MTR) + **1.95% décote MTR > 1.50% billionaire top rate** |
| **Micro-BIC/BNC & TVA** (`50-0, 102 ter, 293 B`) | `Rules/MicroEntrepriseTVA.lean` | 5 | 2026 ceilings (`203.1k / 83.6k / 15k €`), `15,000 €` Loi Le Meur cliff, decoupled `37.5k–83.6k €` TVA zone |
| **PFU vs. Barème** (`200 A, 158 3-2°`) | `Rules/PFU.lean` | 10 | Exact `53.2%` net dividend base & crossover table (barème wins at 0%/11%; PFU wins at ≥30% & 11% décote interest) |
| **Plus-values immobilières** (`150 VC, 1609 nonies G`) | `Rules/PlusValuesImmobilieres.lean` | 16 | 22y IR / 30y PS exemption, **+500 € surtaxe cliff** at `50,000 → 50,001 €`, **67.2% combined MTR** in `250k–260k €` |
| **Droits de succession** (`777, 779`) | `Rules/DroitsSuccession.lean` | 14 | Spousal/PACS exemption, `100k €` (`259,325 €` disability) allowance, monotonicity, `≤ 45%` / `≤ 60%` bounds |
| **CDHR 20% Minimum Tax** (`224`) | `Rules/CDHR.lean` | 15 | Proves `≥ 20%` floor above 330k/660k €, `82.5%` smoothing MTR, **99.7% combined PFU+PS+CDHR MTR** across `[298k, 330k)` single & `[615k, 660k)` couple |

---

## 5. Differential Fuzzing Verification (10,526 Cases)

- Evaluated **10,500 randomized & boundary-stress cases + 26 golden vectors = 10,526 cases** directly through the compiled Lean 4 evaluator (`FuzzRunner.lean`, **24,695 cases/sec** in 0.426s) vs. an independent exact `fractions.Fraction`/`Decimal` reference engine:
- **10,526 / 10,526 exact agreement = `100.0%`**, **`0` discrepancies**, **`0.0` centimes max error**.

---

## 6. Live Sénat PLF 2027 Pre-Enactment Bill Linter

- Scanned **5,107 real French Senate PLF 2027 amendments** (out of 6,062 in texte n° 155, fetched Dec 8, 2026; **944** tax-code amendments).
- Caught **349 pre-enactment findings** (**70 ERRORS** + **279 WARNINGS**) across **238** amendments — including **21 ALREADY-ADOPTED SENATE AMENDMENTS**:
  - `I-5` (`Adopté`): repealing `CGI:199 quater F` leaves **9 active references unpatched** (`CGI:193`, `CGI:197`, etc.).
  - `I-2582 rect.` (`Adopté`): repealing `CGI:1529` leaves **4 active references unpatched**.
  - `I-344 rect. ter` & `I-966` (`Adopté`): non-ASCII `U+2013` EN DASH inside article numbers.
