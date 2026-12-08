/- Unified Lean 4 corpus of all 7 official French tax codes (7,439 articles). -/
import ImpotsLean.Core
import Std.Data.HashMap
import ImpotsLean.Corpus.CGI
import ImpotsLean.Corpus.CGIAnnexe1
import ImpotsLean.Corpus.CGIAnnexe2
import ImpotsLean.Corpus.CGIAnnexe3
import ImpotsLean.Corpus.CGIAnnexe4
import ImpotsLean.Corpus.LPF
import ImpotsLean.Corpus.CIBS

namespace ImpotsLean.Corpus
open ImpotsLean

def allArticles : Array Article := ImpotsLean.Corpus.CGI.articles ++ ImpotsLean.Corpus.CGIAnnexe1.articles ++ ImpotsLean.Corpus.CGIAnnexe2.articles ++ ImpotsLean.Corpus.CGIAnnexe3.articles ++ ImpotsLean.Corpus.CGIAnnexe4.articles ++ ImpotsLean.Corpus.LPF.articles ++ ImpotsLean.Corpus.CIBS.articles

def totalArticleCount : Nat := 7439

/-- Fast O(1) HashMap index of all 7,439 articles by typed `ArticleId`. -/
def articleIndex : Std.HashMap ArticleId Article :=
  allArticles.foldl (init := Std.HashMap.emptyWithCapacity 8192) fun m a => m.insert a.id a

end ImpotsLean.Corpus
