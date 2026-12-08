/-
  ImpotsLean.Linter.PLFLinter
  Pre-enactment "Bill Linter" for French Finance Bills (Projet de loi de finances — PLF).

  Given a proposed legislative diff (repeals, additions, or bracket/threshold changes),
  this module simulates applying the PLF against the full 7,439-article corpus and
  reports:
    1. Every active cross-reference broken by a proposed article repeal (cascading breakage).
    2. Any non-ASCII Unicode homoglyph typo introduced in new references.
    3. Any mathematical invariant violation in a proposed IR barème (non-monotonicity,
       bracket inversion, or >100% marginal tax cliff / "effet de seuil").
-/
import ImpotsLean.Core
import ImpotsLean.Rules.ImpotSurLeRevenu
import Std.Data.HashMap

namespace ImpotsLean.Linter

open ImpotsLean
open ImpotsLean.Rules.IR

/-- A proposed amendment in a Projet de loi de finances (PLF). -/
inductive PLFAction where
  | repealArticle (target : ArticleId)
  | addArticle (article : Article)
  | addReference (ref : CrossRef)
  deriving Repr

/-- A draft Projet de loi de finances (PLF) bill to lint before Parliament votes. -/
structure DraftPLF where
  billTitle   : String
  actions     : List PLFAction
  newBareme   : Option BaremeParams := none
  cliffRule   : Option (Nat → Nat)  := none

/-- A single lint diagnostic emitted before enactment. -/
structure LintFinding where
  severity : String   -- "ERROR" | "WARNING"
  category : String
  message  : String
  deriving Repr

/-- Apply a draft PLF's repeals & additions to the article index. -/
def applyPLF (idx : Std.HashMap ArticleId Article) (bill : DraftPLF) : Std.HashMap ArticleId Article :=
  bill.actions.foldl (init := idx) fun m act =>
    match act with
    | .repealArticle aid => m.erase aid
    | .addArticle a      => m.insert a.id a
    | .addReference _    => m

/-- Run the full pre-enactment linter on a DraftPLF against the live tax corpus & ref graph. -/
def lintPLF
    (idx : Std.HashMap ArticleId Article)
    (refs : Array CrossRef)
    (bill : DraftPLF) : Array LintFinding := Id.run do
  let mut findings : Array LintFinding := #[]
  let updatedIdx := applyPLF idx bill

  -- 1. Check cascading broken cross-references caused by proposed repeals
  let repealedSet : List ArticleId := bill.actions.filterMap fun
    | .repealArticle aid => some aid
    | _ => none

  for aid in repealedSet do
    if !idx.contains aid then
      findings := findings.push {
        severity := "WARNING"
        category := "REPEAL_NONEXISTENT"
        message := s!"Proposed repeal of {aid.code.shortName}:{aid.num}, which does not exist in current corpus."
      }
    else
      let mut brokenCallers : Array ArticleId := #[]
      for r in refs do
        if r.target == aid && updatedIdx.contains r.source then
          brokenCallers := brokenCallers.push r.source
      if brokenCallers.size > 0 then
        let sample := (brokenCallers.toList.take 8).map (fun x => s!"{x.code.shortName}:{x.num}")
        findings := findings.push {
          severity := "ERROR"
          category := "CASCADING_DANGLING_REF"
          message := s!"Repealing {aid.code.shortName}:{aid.num} breaks {brokenCallers.size} active cross-reference(s), e.g. {", ".intercalate sample}."
        }

  -- 2. Check new references added by the bill for unresolved targets or Unicode typos
  for act in bill.actions do
    match act with
    | .addReference r =>
        if hasNonAscii r.target.num then
          findings := findings.push {
            severity := "ERROR"
            category := "UNICODE_HOMOGLYPH_TYPO"
            message := s!"New reference in {r.source.code.shortName}:{r.source.num} -> '{r.target.num}' contains non-ASCII character (possible homoglyph typo like Turkish İ)."
          }
        if !updatedIdx.contains r.target then
          findings := findings.push {
            severity := "ERROR"
            category := "UNRESOLVED_NEW_REF"
            message := s!"New reference {r.source.code.shortName}:{r.source.num} -> {r.target.code.shortName}:{r.target.num} does not resolve."
          }
    | _ => pure ()

  -- 3. Check proposed BaremeParams well-formedness (monotonic brackets & rates <= 100%)
  if let some bp := bill.newBareme then
    if !(bp.seuil1 < bp.seuil2 && bp.seuil2 < bp.seuil3 && bp.seuil3 < bp.seuil4) then
      findings := findings.push {
        severity := "ERROR"
        category := "BRACKET_INVERSION"
        message := s!"Proposed barème thresholds are not strictly increasing: {bp.seuil1}, {bp.seuil2}, {bp.seuil3}, {bp.seuil4}."
      }
    if !(bp.taux1 ≤ bp.taux2 && bp.taux2 ≤ bp.taux3 && bp.taux3 ≤ bp.taux4 && bp.taux4 ≤ 100) then
      findings := findings.push {
        severity := "ERROR"
        category := "NON_PROGRESSIVE_RATES"
        message := s!"Proposed barème rates are non-progressive or >100%: {bp.taux1}%, {bp.taux2}%, {bp.taux3}%, {bp.taux4}%."
      }

  -- 4. Scan proposed tax rule across 0..100,000 € for >100% marginal tax cliffs ("effets de seuil")
  if let some rule := bill.cliffRule then
    let mut r := 0
    let mut foundCliff := false
    while r < 100000 && !foundCliff do
      let t0 := rule r
      let t1 := rule (r + 1)
      if t1 > t0 + 100 then
        let jump := t1 - t0
        findings := findings.push {
          severity := "ERROR"
          category := "EFFET_DE_SEUIL_OVER_100PCT"
          message := s!"Marginal tax cliff detected at R = {r} € -> {r + 1} €: +1 € of income increases tax by {jump / 100}.{jump % 100} € (effective marginal rate > 100%)."
        }
        foundCliff := true
      r := r + 1

  return findings

end ImpotsLean.Linter
