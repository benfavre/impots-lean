# ImpotsLean — Formal Verification of French Tax Law in Lean 4

Live portal: **[https://impots.dev/](https://impots.dev/)**

End-to-end formal verification, statutory defect auditing with per-law Git provenance, full **9,182-document BOFiP** doctrine cross-checking, **23 formalized 2026 French tax domains** (**26 Lean 4.33.1 modules**, **79 build jobs**, **304 kernel-verified theorems**, **0 `sorry`**), unified **38,500-case differential fuzzing** across all 23/23 domains (**100.0% exact agreement**, 0 discrepancies), exhaustive **349-finding live Sénat PLF 2027** amendment linting, and **116 multilingual static pages** (FR/EN/DE/ES) covering **7 official French tax codes** (**7,439 articles**, **13,050 operative cross-references**) plus **7,419 articles of the Code de la sécurité sociale (CSS)**.

## Highlight Formal Proofs (Lean 4.33.1 · 0 `sorry`)

- **CDHR 20% (CGI Art. 224 + LFSS 2026 18.6% PS):** Kernel proof of the **101.1%** combined confiscatory marginal tax rate plateau (82.5% phase-in + 18.6% social levies) between 298k € and 330k €.
- **2026 RGDU Employer Cliff (CSS Art. L241-13 & Décret n° 2026-509):** Kernel proof of the **> +1,313 € employer Superbrut cliff** triggered by a +1 € raise from 65,628 € to 65,629 € (3 × SMIC exit where `T_min = 2.00%` drops discontinuously to `0%`).
- **Taxe sur les Salaires (CGI Art. 1679):** Kernel proof of the **+571.75 € instant cliff** crossing from 1,200 € to 1,201 € gross tax.
- **Niches Fiscales (CGI Art. 200-0 A & 200):** Kernel proof that charitable donations (75% Coluche / 66% general interest) strictly escape the 10,000 € global tax-expenditure cap.
- **IR Décote Collision (CGI Art. 197):** Kernel proof of the **43.5% marginal rate spike** at 29,579 €.
- **IFI Entry Cliff (CGI Art. 964/977):** Kernel proof of the **+1,250.02 € cliff** at 1,300,001 € and **1.95% > 1.50%** décote slope.
- **Statutory Corpus Audit:** 100% of 7,439 articles verified, including 4 Turkish dotted `İ` (U+0130) typos in live CGI law, 240 Git-traced dangling references to repealed articles, 60 mutual `A ↔ B` circular references, and a 2027-01-01 Sunset Radar tracking 1,210 scheduled expirations.
- **Post-Quantum Encrypted Fiscal Profile (`/profile/`):** 100% client-side zero-knowledge fiscal vault combining **ML-KEM-1024** (NIST FIPS 203 Level 5) + **X25519** hybrid KEM via HKDF-SHA-512, **AES-256-GCM**, **ML-DSA-87** (NIST FIPS 204) detached signatures, and **WebAuthn FIDO2 Security Key PRF** (YubiKey, Titan, SoloKey, Passkeys) + Scrypt (`N = 32,768`).
- **Air-Gapped Linux 7.x Wasm Sandbox (`/sandbox/` via [unkernel.dev](https://unkernel.dev/)):** Boots a real Linux 7.x kernel compiled to WebAssembly (`unkernel.wasm`) with `COOP`/`COEP` isolation, mounting `/impots/` (Lean proofs, audit data, and RAM-only unlocked PQ profile) over 9p plus native guest commands `impots-calc`, `impots-audit`, and `impots-pq`.

## Quick Start

```bash
# 0. Clone all 8 official DILA/Tricoteuses French fiscal & CSS repos into data/
./scripts/setup_data.sh

# 1. Build all 79 Lean 4.33.1 jobs & run the native verifier
cd lean && lake build && lake exe impots-check

# 2. Run the unified 23-domain (38,500-case) differential fuzzer
cd .. && python3 scripts/differential_fuzz.py && python3 scripts/fuzz_all_23.py

# 3. Run the exhaustive Sénat PLF 2027 linter (all 349 findings) & full BOFiP audit
python3 scripts/lint_live_plf.py
python3 scripts/bofip_full_audit.py

# 4. Export compact datasets & check/build the impots.dev Astro + Svelte 5 site
python3 scripts/export_site_data.py
cd site && bun install && bun run check && bun run build
```

## License

MIT License — see [LICENSE](LICENSE). Official French statutory texts remain under **Licence Ouverte / Open Licence v2.0 (Etalab / DILA)**.
