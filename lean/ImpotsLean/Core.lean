/-
  ImpotsLean.Core
  Formal type-theoretic foundation for French tax law (Code général des impôts,
  Annexes I–IV, Livre des procédures fiscales, Code des impositions sur les biens et services).

  All articles, effective-date intervals, cross-references, and legislative provenance
  are represented as Lean 4 inductive types with decidable verification predicates,
  so the Lean 4 kernel itself verifies both valid references and counterexample proofs
  of statutory drafting errors.
-/

namespace ImpotsLean

/-- The 7 official French tax codes managed by DILA / Légifrance. -/
inductive TaxCode where
  | CGI          -- Code général des impôts (LEGITEXT000006069577)
  | CGI_ANNEXE_1 -- Annexe I au CGI
  | CGI_ANNEXE_2 -- Annexe II au CGI
  | CGI_ANNEXE_3 -- Annexe III au CGI
  | CGI_ANNEXE_4 -- Annexe IV au CGI
  | LPF          -- Livre des procédures fiscales
  | CIBS         -- Code des impositions sur les biens et services
  deriving DecidableEq, Repr, BEq, Hashable

def TaxCode.shortName : TaxCode → String
  | .CGI          => "CGI"
  | .CGI_ANNEXE_1 => "CGI_ANNEXE_1"
  | .CGI_ANNEXE_2 => "CGI_ANNEXE_2"
  | .CGI_ANNEXE_3 => "CGI_ANNEXE_3"
  | .CGI_ANNEXE_4 => "CGI_ANNEXE_4"
  | .LPF          => "LPF"
  | .CIBS         => "CIBS"

/-- Statutory lifecycle state from DILA LEGI metadata (`État`). -/
inductive ArticleStatus where
  | VIGUEUR      -- Currently in force indefinitely (or until dateFin)
  | ABROGE_DIFF  -- In force now, scheduled for future repeal on dateFin
  | ABROGE       -- Repealed (should not remain live / cited as operative)
  | MODIFIE      -- Superseded version
  | UNKNOWN
  deriving DecidableEq, Repr, BEq

/-- Calendar date encoded as YYYYMMDD (Nat) for decidable linear ordering in the kernel. -/
structure Date where
  yyyymmdd : Nat
  deriving DecidableEq, Repr, BEq, Ord

instance : LE Date := ⟨fun a b => a.yyyymmdd ≤ b.yyyymmdd⟩
instance : LT Date := ⟨fun a b => a.yyyymmdd < b.yyyymmdd⟩
instance (a b : Date) : Decidable (a ≤ b) := inferInstanceAs (Decidable (a.yyyymmdd ≤ b.yyyymmdd))
instance (a b : Date) : Decidable (a < b) := inferInstanceAs (Decidable (a.yyyymmdd < b.yyyymmdd))

/-- Sentinel dates used by DILA / Légifrance. -/
def Date.indefiniteEnd : Date := ⟨29990101⟩
def Date.conditionalRepealSentinel : Date := ⟨22220222⟩
def Date.todaySnapshot : Date := ⟨20261208⟩
def Date.jan1_2027 : Date := ⟨20270101⟩

/-- Canonical typed reference to an article in one of the 7 French tax codes. -/
structure ArticleId where
  code : TaxCode
  num  : String
  deriving DecidableEq, Repr, BEq, Hashable

/-- Formal record of a codified French tax article. -/
structure Article where
  id        : ArticleId
  legiId    : String
  status    : ArticleStatus
  dateDebut : Date
  dateFin   : Date
  deriving DecidableEq, Repr, BEq

/-- Formal record of an operative cross-reference (`renvoi`) extracted from statutory text. -/
structure CrossRef where
  source : ArticleId
  target : ArticleId
  rawMatch : String
  deriving DecidableEq, Repr, BEq

/-- Provenance metadata traced via Git commit history (exact French Law / Decree). -/
structure LawCommit where
  sha  : String
  date : String
  law  : String
  deriving DecidableEq, Repr, BEq

/-- Taxonomy of formally verifiable statutory drafting defects. -/
inductive DefectKind where
  | unicodeTypo          -- Non-ASCII homoglyph (e.g. Turkish U+0130 'İ' instead of 'I')
  | danglingRepealedRef  -- Operative article cites a repealed article (proven via Git history)
  | deadSubdivisionRef   -- Live article cites a Roman-numeral section explicitly marked (Abrogé)
  | wrongStatutoryPrefix -- Wrong L./R.* prefix in cross-code citation (e.g. LPF L. 196 vs R* 196-1)
  | refToAbrogeInHead    -- Live VIGUEUR article cites an article marked ABROGE
  | temporalCliff        -- Indefinite VIGUEUR article cites an ABROGE_DIFF article expiring soon
  deriving DecidableEq, Repr, BEq

/-- A formally documented statutory defect with legislative blame provenance. -/
structure TracedDefect where
  kind         : DefectKind
  source       : ArticleId
  target       : ArticleId
  introducedBy : LawCommit
  repealedBy   : Option LawCommit
  note         : String
  deriving DecidableEq, Repr, BEq

-- ============================================================================
-- Decidable Kernel Predicates
-- ============================================================================

/-- True iff `a` is legally in force on date `d`. -/
def Article.isInForceOn (a : Article) (d : Date) : Bool :=
  (a.status == .VIGUEUR || a.status == .ABROGE_DIFF) &&
  decide (a.dateDebut ≤ d) &&
  decide (d < a.dateFin)

/-- True iff `a` is scheduled to expire on or before a concrete cutoff date `cutoff`. -/
def Article.expiresBefore (a : Article) (cutoff : Date) : Bool :=
  a.status == .ABROGE_DIFF &&
  decide (a.dateFin < Date.conditionalRepealSentinel) &&
  decide (a.dateFin ≤ cutoff)

/-- True iff a string contains any non-ASCII character (detects Turkish `İ` U+0130 homoglyphs). -/
def hasNonAscii (s : String) : Bool :=
  s.toList.any (fun c => c.toNat > 127)

/-- Lookup an article in a finite corpus list. -/
def findArticle (corpus : List Article) (aid : ArticleId) : Option Article :=
  corpus.find? (fun a => a.id == aid)

/-- Predicate: a cross-reference resolves to an existing article in the corpus. -/
def refResolves (corpus : List Article) (r : CrossRef) : Bool :=
  (findArticle corpus r.target).isSome

/-- Predicate: a cross-reference resolves AND its target is legally in force on date `d`. -/
def refValidOn (corpus : List Article) (d : Date) (r : CrossRef) : Bool :=
  match findArticle corpus r.target with
  | some tgt => tgt.isInForceOn d
  | none     => false

/-- Predicate: a VIGUEUR indefinite article cites a target that expires by `cutoff` (temporal cliff). -/
def isTemporalCliff (corpus : List Article) (cutoff : Date) (r : CrossRef) : Bool :=
  match findArticle corpus r.source, findArticle corpus r.target with
  | some src, some tgt =>
      src.status == .VIGUEUR &&
      decide (src.dateFin == Date.indefiniteEnd) &&
      tgt.expiresBefore cutoff
  | _, _ => false

/-- Theorem: any article with status ABROGE is never in force on any date. -/
theorem abroge_never_in_force (a : Article) (d : Date) (h : a.status = .ABROGE) :
    a.isInForceOn d = false := by
  unfold Article.isInForceOn
  rw [h]
  rfl

/-- Theorem: if a reference target has a non-ASCII character, it fails ASCII hygiene. -/
theorem unicode_typo_detected (s : String) (h : hasNonAscii s = true) :
    ∃ c ∈ s.toList, c.toNat > 127 := by
  unfold hasNonAscii at h
  exact List.any_eq_true.mp h |>.imp fun _ ⟨hm, hp⟩ => ⟨hm, decide_eq_true_eq.mp hp⟩

end ImpotsLean
