import ImpotsLean

open ImpotsLean
open ImpotsLean.Corpus
open ImpotsLean.Corpus.CrossRefs
open ImpotsLean.Rules.IR
open ImpotsLean.Rules.IS
open ImpotsLean.Rules.IFI
open ImpotsLean.Rules.MicroTVA
open ImpotsLean.Rules.PFU
open ImpotsLean.Rules.PlusValuesImmobilieres
open ImpotsLean.Rules.DroitsSuccession
open ImpotsLean.Rules.CDHR
open ImpotsLean.Checks.DefectProofs
open ImpotsLean.Linter

def fmtCents (c : Nat) : String :=
  let eur := c / 100
  let rem := c % 100
  let pad := if rem < 10 then s!"0{rem}" else s!"{rem}"
  s!"{eur}.{pad} €"

def runAudit : IO Unit := do
  let idx := articleIndex
  let refs := allRefs

  let mut resolved := 0
  let mut unresolved := 0
  let mut unicodeTypos := 0
  let mut cliff2027 := 0
  let mut refToAbroge := 0

  for r in refs do
    if hasNonAscii r.target.num then
      unicodeTypos := unicodeTypos + 1
    match idx.get? r.target with
    | none => unresolved := unresolved + 1
    | some tgt =>
        resolved := resolved + 1
        if tgt.status == .ABROGE then
          if let some src := idx.get? r.source then
            if src.status == .VIGUEUR then
              refToAbroge := refToAbroge + 1
        if let some src := idx.get? r.source then
          if src.status == .VIGUEUR && src.dateFin == Date.indefiniteEnd && tgt.expiresBefore Date.jan1_2027 then
            cliff2027 := cliff2027 + 1

  IO.println "=== Layer 1: Full-Corpus Lean 4 Audit (7 Official French Tax Codes) ==="
  IO.println s!"  Articles formalized & verified: {allArticles.size}"
  IO.println s!"  Operative cross-references:     {refs.size}"
  IO.println s!"    Resolved references:          {resolved}"
  IO.println s!"    Unresolved active refs:       {unresolved}"
  IO.println s!"    Unicode homoglyph typos (İ):  {unicodeTypos}"
  IO.println s!"    VIGUEUR -> ABROGE refs:       {refToAbroge}"
  IO.println s!"    2027-01-01 temporal cliffs:   {cliff2027}"
  IO.println s!"    Kernel-witnessed defects:     {allWitnessedDefects.length}"

def runRulesSummary : IO Unit := do
  IO.println ""
  IO.println "=== Layer 2: Kernel-Verified 2026 French Tax Rules & Proven Cliffs ==="
  IO.println "  [IR — CGI Art. 197 + 223 sexies (CEHR)]"
  let t20k := impotNetCentimes cgi197_2026 .celibataire 20000 4
  let t29579 := impotNetCentimes cgi197_2026 .celibataire 29579 4
  let t29594 := impotNetCentimes cgi197_2026 .celibataire 29594 4
  let t50k := impotNetCentimes cgi197_2026 .celibataire 50000 4
  let t50kDom := impotNetCompletCentimes cgi197_2026 .celibataire .dom30Pct 50000 4
  let t600k := impotNetCentimes cgi197_2026 .celibataire 600000 4
  let cehr600k := cehrCentimes .celibataire 600000
  IO.println s!"    Single 1p, 20,000 €:          {fmtCents t20k}"
  IO.println s!"    Single 1p, 29,579 -> 29,594€: {fmtCents t29579} -> {fmtCents t29594} (43.5% décote/30% bracket collision!)"
  IO.println s!"    Single 1p, 50,000 € Métro:    {fmtCents t50k} | DOM-30%: {fmtCents t50kDom}"
  IO.println s!"    Single 1p, 600,000 €:         IR {fmtCents t600k} + CEHR {fmtCents cehr600k} (49% top marginal rate)"

  IO.println "  [IS — CGI Art. 219 (PME 15% / Normal 25%)]"
  let isBefore := isCentimes 50000 10000000 true
  let isAfter  := isCentimes 50000 10000001 true
  IO.println s!"    Profit 50k€, CA 10,000,000 €: {fmtCents isBefore}"
  IO.println s!"    Profit 50k€, CA 10,000,001 €: {fmtCents isAfter} (+{fmtCents (isAfter - isBefore)} cliff on +1 € CA!)"

  IO.println "  [IFI — CGI Art. 964 & 977]"
  let ifi0 := ifiNetCentimes 1300000
  let ifi1 := ifiNetCentimes 1300001
  let ifi131 := ifiNetCentimes 1310000
  let ifi132 := ifiNetCentimes 1320000
  IO.println s!"    Patrimoine 1,300,000 €:       {fmtCents ifi0}"
  IO.println s!"    Patrimoine 1,300,001 €:       {fmtCents ifi1} (+1,250 € entry cliff on +1 €!)"
  IO.println s!"    1,310,000 € -> 1,320,000 €:   +{fmtCents (ifi132 - ifi131)} (1.95% marginal rate > 1.50% billionaire rate!)"

  IO.println "  [Micro-Entreprise & TVA — CGI Art. 50-0, 102 ter, 293 B]"
  IO.println s!"    Micro-BIC Vente 100k € -> bénéfice imposable: {beneficeImposableMicro .bicVente 100000} € (abatt. 71%)"
  IO.println s!"    Micro-BNC 50k € -> eligible Micro={eligibleMicro2026 .bnc 50000}, eligible Franchise TVA={eligibleFranchiseTVA .prestationsServices 50000 50000}"

  IO.println "  [PFU vs Barème — CGI Art. 200 A & Art. 158 3-2°]"
  IO.println s!"    Dividende 10,000 €: PFU 30% = {pfuTotal 10000 / 100000} € vs Barème TMI 11% = {baremeDividendeTotal 11 10000 / 100000} € vs TMI 30% = {baremeDividendeTotal 30 10000 / 100000} €"

  IO.println "  [Plus-values immobilières & Surtaxe — CGI Art. 150 VC & 1609 nonies G]"
  IO.println s!"    PV 100k € (0 yr): {fmtCents (totalPVImmoCentimes 100000 0)} | (22 yrs, IR exempt): {fmtCents (totalPVImmoCentimes 100000 22)} | (30 yrs): {fmtCents (totalPVImmoCentimes 100000 30)}"
  IO.println s!"    Surtaxe 50,000 € -> 50,001 €: {fmtCents (surtaxeCentimes 50000)} -> {fmtCents (surtaxeCentimes 50001)} (+500 € entry cliff!)"

  IO.println "  [Droits de succession — CGI Art. 777 & 779]"
  IO.println s!"    Direct line 200k €: {fmtCents (droitsSuccessionCentimes .ligneDirecte 200000)} | Sibling 200k €: {fmtCents (droitsSuccessionCentimes .frereSoeur 200000)} | Non-relative 200k €: {fmtCents (droitsSuccessionCentimes .nonParent 200000)}"

  IO.println "  [CDHR 20% Minimum Tax — CGI Art. 224 (LF 2025/2026)]"
  let cdhrBefore := totalTaxPurePFUWithCDHRTT .celibataire 300000 / 100
  let cdhrAfter  := totalTaxPurePFUWithCDHRTT .celibataire 310000 / 100
  IO.println s!"    Pure PFU single 300k -> 310k € (+10k €): +{fmtCents (cdhrAfter - cdhrBefore)} (99.7% combined marginal rate in CDHR smoothing band!)"

def runLinterDemo : IO Unit := do
  IO.println ""
  IO.println "=== Layer 3: PLF 2027 Pre-Enactment Bill Linter Demo ==="
  let demoBill : DraftPLF := {
    billTitle := "PLF 2027 Demo — Proposed Reform with Drafting Bugs"
    actions := [
      .repealArticle ⟨.CGI, "197"⟩,
      .repealArticle ⟨.CGI, "200"⟩,
      .addReference ⟨⟨.CGI, "197"⟩, ⟨.CGI, "1609 İ"⟩, "1609 İ"⟩
    ]
    cliffRule := some proposedPLFWithCliff
  }
  let findings := lintPLF articleIndex allRefs demoBill
  IO.println s!"  Bill: {demoBill.billTitle}"
  IO.println s!"  Detected {findings.size} pre-enactment error(s):"
  for f in findings do
    IO.println s!"    [{f.severity}] ({f.category}) {f.message}"

def main (args : List String) : IO Unit := do
  IO.println "======================================================================"
  IO.println "  ImpotsLean — Formal Verification of French Tax Law in Lean 4.33.1"
  IO.println "======================================================================"
  match args with
  | ["audit"] => runAudit
  | ["rules"] => runRulesSummary
  | ["lint"]  => runLinterDemo
  | _         => runAudit; runRulesSummary; runLinterDemo
