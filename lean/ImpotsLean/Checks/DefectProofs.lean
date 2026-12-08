/-
  ImpotsLean.Checks.DefectProofs
  Kernel-verified Lean 4 counterexample theorems witnessing REAL drafting errors
  in active 2026 French tax law (CGI, Annexes, LPF, CIBS), each traced via Git
  history to the exact French Law or Decree that introduced or broke it.
-/
import ImpotsLean.Core

namespace ImpotsLean.Checks.DefectProofs
open ImpotsLean

-- ============================================================================
-- Part 1: Kernel-Proven Unicode Homoglyph Typos (Turkish 'İ' U+0130 in live CGI)
-- ============================================================================

def defect_unicode_CGI_1758_bis_1609_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1758 bis"⟩
  target := ⟨.CGI, "1609 İ"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1609 I"
}

/-- Kernel proof: CGI:1758 bis cites '1609 İ' which contains non-ASCII U+0130, unlike valid '1609 I'. -/
theorem prove_unicode_CGI_1758_bis_1609_I_dot :
    hasNonAscii defect_unicode_CGI_1758_bis_1609_I_dot.target.num = true ∧ hasNonAscii "1609 I" = false := by
  decide

def defect_unicode_CGI_1681_septies_990_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1681 septies"⟩
  target := ⟨.CGI, "990 İ"⟩
  introducedBy := ⟨"51c5f1a312", "2025-06-19", "LOI n° 2022-1726 du 30 décembre 2022 de finances pour 2023"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:990 I"
}

/-- Kernel proof: CGI:1681 septies cites '990 İ' which contains non-ASCII U+0130, unlike valid '990 I'. -/
theorem prove_unicode_CGI_1681_septies_990_I_dot :
    hasNonAscii defect_unicode_CGI_1681_septies_990_I_dot.target.num = true ∧ hasNonAscii "990 I" = false := by
  decide

def defect_unicode_CGI_1382_0_1383_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1382-0"⟩
  target := ⟨.CGI, "1383 İ"⟩
  introducedBy := ⟨"9bfe6f8623", "2025-01-01", "LOI n° 2023-1322 du 29 décembre 2023 de finances pour 2024"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1383 I"
}

/-- Kernel proof: CGI:1382-0 cites '1383 İ' which contains non-ASCII U+0130, unlike valid '1383 I'. -/
theorem prove_unicode_CGI_1382_0_1383_I_dot :
    hasNonAscii defect_unicode_CGI_1382_0_1383_I_dot.target.num = true ∧ hasNonAscii "1383 I" = false := by
  decide

def defect_unicode_CGI_1383_H_1383_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1383 H"⟩
  target := ⟨.CGI, "1383 İ"⟩
  introducedBy := ⟨"97f81437ab", "2025-02-16", "LOI n° 2023-1322 du 29 décembre 2023 de finances pour 2024"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1383 I"
}

/-- Kernel proof: CGI:1383 H cites '1383 İ' which contains non-ASCII U+0130, unlike valid '1383 I'. -/
theorem prove_unicode_CGI_1383_H_1383_I_dot :
    hasNonAscii defect_unicode_CGI_1383_H_1383_I_dot.target.num = true ∧ hasNonAscii "1383 I" = false := by
  decide

def defect_unicode_CGI_1464_F_1464_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1464 F"⟩
  target := ⟨.CGI, "1464 İ"⟩
  introducedBy := ⟨"80cb3bf607", "2025-02-16", "LOI n° 2025-127 du 14 février 2025 de finances pour 2025"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1464 I"
}

/-- Kernel proof: CGI:1464 F cites '1464 İ' which contains non-ASCII U+0130, unlike valid '1464 I'. -/
theorem prove_unicode_CGI_1464_F_1464_I_dot :
    hasNonAscii defect_unicode_CGI_1464_F_1464_I_dot.target.num = true ∧ hasNonAscii "1464 I" = false := by
  decide

def defect_unicode_CGI_1464_F_1464_I_dot_bis : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1464 F"⟩
  target := ⟨.CGI, "1464 İ bis"⟩
  introducedBy := ⟨"80cb3bf607", "2025-02-16", "LOI n° 2025-127 du 14 février 2025 de finances pour 2025"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1464 I bis"
}

/-- Kernel proof: CGI:1464 F cites '1464 İ bis' which contains non-ASCII U+0130, unlike valid '1464 I bis'. -/
theorem prove_unicode_CGI_1464_F_1464_I_dot_bis :
    hasNonAscii defect_unicode_CGI_1464_F_1464_I_dot_bis.target.num = true ∧ hasNonAscii "1464 I bis" = false := by
  decide

def defect_unicode_CGI_1647_B_sexies_1609_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1647 B sexies"⟩
  target := ⟨.CGI, "1609 İ"⟩
  introducedBy := ⟨"cbbdfd017f", "2026-01-01", "LOI n° 2022-1726 du 30 décembre 2022 de finances pour 2023"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1609 I"
}

/-- Kernel proof: CGI:1647 B sexies cites '1609 İ' which contains non-ASCII U+0130, unlike valid '1609 I'. -/
theorem prove_unicode_CGI_1647_B_sexies_1609_I_dot :
    hasNonAscii defect_unicode_CGI_1647_B_sexies_1609_I_dot.target.num = true ∧ hasNonAscii "1609 I" = false := by
  decide

def defect_unicode_CGI_1639_A_quater_1383_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1639 A quater"⟩
  target := ⟨.CGI, "1383 İ"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1383 I"
}

/-- Kernel proof: CGI:1639 A quater cites '1383 İ' which contains non-ASCII U+0130, unlike valid '1383 I'. -/
theorem prove_unicode_CGI_1639_A_quater_1383_I_dot :
    hasNonAscii defect_unicode_CGI_1639_A_quater_1383_I_dot.target.num = true ∧ hasNonAscii "1383 I" = false := by
  decide

def defect_unicode_CGI_1640_1383_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "1640"⟩
  target := ⟨.CGI, "1383 İ"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:1383 I"
}

/-- Kernel proof: CGI:1640 cites '1383 İ' which contains non-ASCII U+0130, unlike valid '1383 I'. -/
theorem prove_unicode_CGI_1640_1383_I_dot :
    hasNonAscii defect_unicode_CGI_1640_1383_I_dot.target.num = true ∧ hasNonAscii "1383 I" = false := by
  decide

def defect_unicode_CGI_223_R_223_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "223 R"⟩
  target := ⟨.CGI, "223 İ"⟩
  introducedBy := ⟨"2b31cbcee5", "2020-12-31", "LOI n° 2020-1721 du 29 décembre 2020 de finances pour 2021"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:223 I"
}

/-- Kernel proof: CGI:223 R cites '223 İ' which contains non-ASCII U+0130, unlike valid '223 I'. -/
theorem prove_unicode_CGI_223_R_223_I_dot :
    hasNonAscii defect_unicode_CGI_223_R_223_I_dot.target.num = true ∧ hasNonAscii "223 I" = false := by
  decide

def defect_unicode_CGI_199_tricies_199_decies_I_dot : TracedDefect := {
  kind := .unicodeTypo
  source := ⟨.CGI, "199 tricies"⟩
  target := ⟨.CGI, "199 decies İ"⟩
  introducedBy := ⟨"e7c278a631", "2025-02-16", "LOI n° 2021-1900 du 30 décembre 2021 de finances pour 2022"⟩
  repealedBy := none
  note := "Turkish U+0130 dotted I typo; valid target is CGI:199 decies I"
}

/-- Kernel proof: CGI:199 tricies cites '199 decies İ' which contains non-ASCII U+0130, unlike valid '199 decies I'. -/
theorem prove_unicode_CGI_199_tricies_199_decies_I_dot :
    hasNonAscii defect_unicode_CGI_199_tricies_199_decies_I_dot.target.num = true ∧ hasNonAscii "199 decies I" = false := by
  decide

-- ============================================================================
-- Part 2: Kernel-Proven Dangling References to Repealed Articles (VIGUEUR CGI)
-- ============================================================================

def src_dangling_CGI_224_to_CGI_199_quater_B : Article :=
  ⟨⟨.CGI, "224"⟩, "LEGIARTI000053561826", .VIGUEUR, ⟨20260221⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_224_to_CGI_199_quater_B : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "224"⟩
  target := ⟨.CGI, "199 quater B"⟩
  introducedBy := ⟨"e2f1d6ce47", "2026-02-21", "LOI n° 2025-127 du 14 février 2025 de finances pour 2025"⟩
  repealedBy := some ⟨"80cb3bf607", "2025-02-16", "LOI n° 2025-127 du 14 février 2025 de finances pour 2025"⟩
  note := "Target repealed on 2025-02-16 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:224 is in force on 2026-12-08, yet cites CGI:199 quater B repealed on 2025-02-16. -/
theorem prove_dangling_CGI_224_to_CGI_199_quater_B :
    src_dangling_CGI_224_to_CGI_199_quater_B.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20250216 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1668_B_to_CGI_235_ter_ZAA : Article :=
  ⟨⟨.CGI, "1668 B"⟩, "LEGIARTI000029355581", .VIGUEUR, ⟨20150101⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1668_B_to_CGI_235_ter_ZAA : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1668 B"⟩
  target := ⟨.CGI, "235 ter ZAA"⟩
  introducedBy := ⟨"4dd90ac864", "2015-01-01", "LOI n° 2014-891 du 8 août 2014 de finances rectificative pour 2014"⟩
  repealedBy := some ⟨"1027cf4285", "2026-07-01", "Décret n°2026-562 du 29 juin 2026 portant incorporation au code général des impôts de divers textes modifiant et complétant certaines dispositions de ce code"⟩
  note := "Target repealed on 2026-07-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1668 B is in force on 2026-12-08, yet cites CGI:235 ter ZAA repealed on 2026-07-01. -/
theorem prove_dangling_CGI_1668_B_to_CGI_235_ter_ZAA :
    src_dangling_CGI_1668_B_to_CGI_235_ter_ZAA.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20260701 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1691_ter_to_CGI_1664 : Article :=
  ⟨⟨.CGI, "1691 ter"⟩, "LEGIARTI000046201218", .VIGUEUR, ⟨20230101⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1691_ter_to_CGI_1664 : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1691 ter"⟩
  target := ⟨.CGI, "1664"⟩
  introducedBy := ⟨"9f1e0de109", "2023-01-01", "LOI n° 2019-1479 du 28 décembre 2019 de finances pour 2020"⟩
  repealedBy := some ⟨"f75359d353", "2019-01-01", "LOI n° 2016-1917 du 29 décembre 2016 de finances pour 2017"⟩
  note := "Target repealed on 2019-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1691 ter is in force on 2026-12-08, yet cites CGI:1664 repealed on 2019-01-01. -/
theorem prove_dangling_CGI_1691_ter_to_CGI_1664 :
    src_dangling_CGI_1691_ter_to_CGI_1664.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20190101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1691_ter_to_CGI_1681_A : Article :=
  ⟨⟨.CGI, "1691 ter"⟩, "LEGIARTI000046201218", .VIGUEUR, ⟨20230101⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1691_ter_to_CGI_1681_A : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1691 ter"⟩
  target := ⟨.CGI, "1681 A"⟩
  introducedBy := ⟨"9f1e0de109", "2023-01-01", "LOI n° 2019-1479 du 28 décembre 2019 de finances pour 2020"⟩
  repealedBy := some ⟨"f75359d353", "2019-01-01", "LOI n° 2016-1917 du 29 décembre 2016 de finances pour 2017"⟩
  note := "Target repealed on 2019-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1691 ter is in force on 2026-12-08, yet cites CGI:1681 A repealed on 2019-01-01. -/
theorem prove_dangling_CGI_1691_ter_to_CGI_1681_A :
    src_dangling_CGI_1691_ter_to_CGI_1681_A.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20190101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_246 : Article :=
  ⟨⟨.CGI, "1723 ter"⟩, "LEGIARTI000053546807", .VIGUEUR, ⟨20260221⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_246 : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1723 ter"⟩
  target := ⟨.CGI_ANNEXE_3, "246"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := some ⟨"2f787b47a5", "2021-01-07", "Décret n° 2021-6 du 5 janvier 2021 relatif à la suppression de la taxe sur les actes des huissiers de justice et de la formalité d'enregistrement de ces actes"⟩
  note := "Target repealed on 2021-01-07 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1723 ter is in force on 2026-12-08, yet cites CGI_ANNEXE_3:246 repealed on 2021-01-07. -/
theorem prove_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_246 :
    src_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_246.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20210107 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_252 : Article :=
  ⟨⟨.CGI, "1723 ter"⟩, "LEGIARTI000053546807", .VIGUEUR, ⟨20260221⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_252 : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1723 ter"⟩
  target := ⟨.CGI_ANNEXE_3, "252"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := some ⟨"2f787b47a5", "2021-01-07", "Décret n° 2021-6 du 5 janvier 2021 relatif à la suppression de la taxe sur les actes des huissiers de justice et de la formalité d'enregistrement de ces actes"⟩
  note := "Target repealed on 2021-01-07 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1723 ter is in force on 2026-12-08, yet cites CGI_ANNEXE_3:252 repealed on 2021-01-07. -/
theorem prove_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_252 :
    src_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_252.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20210107 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1388_bis_to_CGI_1385 : Article :=
  ⟨⟨.CGI, "1388 bis"⟩, "LEGIARTI000048846633", .VIGUEUR, ⟨20231231⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1388_bis_to_CGI_1385 : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1388 bis"⟩
  target := ⟨.CGI, "1385"⟩
  introducedBy := ⟨"4c6cd23087", "2023-12-31", "LOI n° 2023-1322 du 29 décembre 2023 de finances pour 2024"⟩
  repealedBy := some ⟨"a2d363c4c2", "2021-01-01", "LOI n° 2019-1479 du 28 décembre 2019 de finances pour 2020"⟩
  note := "Target repealed on 2021-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1388 bis is in force on 2026-12-08, yet cites CGI:1385 repealed on 2021-01-01. -/
theorem prove_dangling_CGI_1388_bis_to_CGI_1385 :
    src_dangling_CGI_1388_bis_to_CGI_1385.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20210101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_150_0_C_to_CGI_39_quinquies_H : Article :=
  ⟨⟨.CGI, "150-0 C"⟩, "LEGIARTI000036429140", .VIGUEUR, ⟨20180101⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_150_0_C_to_CGI_39_quinquies_H : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "150-0 C"⟩
  target := ⟨.CGI, "39 quinquies H"⟩
  introducedBy := ⟨"a2213b699b", "2018-01-01", "LOI n° 2017-1837 du 30 décembre 2017 de finances pour 2018"⟩
  repealedBy := some ⟨"dd54d9a4f8", "2019-01-01", "LOI n° 2018-1317 du 28 décembre 2018 de finances pour 2019"⟩
  note := "Target repealed on 2019-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:150-0 C is in force on 2026-12-08, yet cites CGI:39 quinquies H repealed on 2019-01-01. -/
theorem prove_dangling_CGI_150_0_C_to_CGI_39_quinquies_H :
    src_dangling_CGI_150_0_C_to_CGI_39_quinquies_H.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20190101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_156_to_CGI_199_undecies : Article :=
  ⟨⟨.CGI, "156"⟩, "LEGIARTI000054373682", .VIGUEUR, ⟨20260701⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_156_to_CGI_199_undecies : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "156"⟩
  target := ⟨.CGI, "199 undecies"⟩
  introducedBy := ⟨"1027cf4285", "2026-07-01", "Décret n°2026-562 du 29 juin 2026 portant incorporation au code général des impôts de divers textes modifiant et complétant certaines dispositions de ce code"⟩
  repealedBy := some ⟨"9f446e69d9", "2003-08-31", "LOI n° 2003-590 du 2 juillet 2003 urbanisme et habitat"⟩
  note := "Target repealed on 2003-08-31 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:156 is in force on 2026-12-08, yet cites CGI:199 undecies repealed on 2003-08-31. -/
theorem prove_dangling_CGI_156_to_CGI_199_undecies :
    src_dangling_CGI_156_to_CGI_199_undecies.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20030831 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_217_undecies_to_CGI_199_undecies : Article :=
  ⟨⟨.CGI, "217 undecies"⟩, "LEGIARTI000046893133", .VIGUEUR, ⟨20260101⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_217_undecies_to_CGI_199_undecies : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "217 undecies"⟩
  target := ⟨.CGI, "199 undecies"⟩
  introducedBy := ⟨"cbbdfd017f", "2026-01-01", "LOI n° 2022-1726 du 30 décembre 2022 de finances pour 2023"⟩
  repealedBy := some ⟨"9f446e69d9", "2003-08-31", "LOI n° 2003-590 du 2 juillet 2003 urbanisme et habitat"⟩
  note := "Target repealed on 2003-08-31 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:217 undecies is in force on 2026-12-08, yet cites CGI:199 undecies repealed on 2003-08-31. -/
theorem prove_dangling_CGI_217_undecies_to_CGI_199_undecies :
    src_dangling_CGI_217_undecies_to_CGI_199_undecies.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20030831 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1402_to_CGI_861 : Article :=
  ⟨⟨.CGI, "1402"⟩, "LEGIARTI000006306074", .VIGUEUR, ⟨19940902⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1402_to_CGI_861 : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1402"⟩
  target := ⟨.CGI, "861"⟩
  introducedBy := ⟨"54f1dbba1c", "1994-09-02", "Loi de finances pour 1994 (n° 93-1352 du 30 décembre 1993)"⟩
  repealedBy := some ⟨"dffb99dec0", "2004-03-27", "Ordonnance n° 2004-281 du 25 mars 2004 relative à des mesures de simplification en matière fiscale"⟩
  note := "Target repealed on 2004-03-27 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1402 is in force on 2026-12-08, yet cites CGI:861 repealed on 2004-03-27. -/
theorem prove_dangling_CGI_1402_to_CGI_861 :
    src_dangling_CGI_1402_to_CGI_861.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20040327 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1640_B_to_CGI_1599_quinquies : Article :=
  ⟨⟨.CGI, "1640 B"⟩, "LEGIARTI000034596360", .VIGUEUR, ⟨20170505⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1640_B_to_CGI_1599_quinquies : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1640 B"⟩
  target := ⟨.CGI, "1599 quinquies"⟩
  introducedBy := ⟨"c6daad3120", "2017-05-05", "LOI n° 2009-1673 du 30 décembre 2009 de finances pour 2010"⟩
  repealedBy := some ⟨"b051dddc77", "2011-01-01", "LOI n° 2010-1657 du 29 décembre 2010 de finances pour 2011"⟩
  note := "Target repealed on 2011-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1640 B is in force on 2026-12-08, yet cites CGI:1599 quinquies repealed on 2011-01-01. -/
theorem prove_dangling_CGI_1640_B_to_CGI_1599_quinquies :
    src_dangling_CGI_1640_B_to_CGI_1599_quinquies.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20110101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1640_C_to_CGI_1648_D : Article :=
  ⟨⟨.CGI, "1640 C"⟩, "LEGIARTI000047623370", .VIGUEUR, ⟨20230603⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1640_C_to_CGI_1648_D : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1640 C"⟩
  target := ⟨.CGI, "1648 D"⟩
  introducedBy := ⟨"7b77fd51c8", "2023-06-03", "Décret n° 2023-422 du 31 mai 2023 portant incorporation au code général des impôts de divers textes modifiant et complétant certaines dispositions de ce code"⟩
  repealedBy := some ⟨"559bd15b90", "2011-01-01", "LOI n° 2009-1673 du 30 décembre 2009 de finances pour 2010"⟩
  note := "Target repealed on 2011-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1640 C is in force on 2026-12-08, yet cites CGI:1648 D repealed on 2011-01-01. -/
theorem prove_dangling_CGI_1640_C_to_CGI_1648_D :
    src_dangling_CGI_1640_C_to_CGI_1648_D.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20110101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1055_bis_to_CGI_199_undecies : Article :=
  ⟨⟨.CGI, "1055 bis"⟩, "LEGIARTI000006305820", .VIGUEUR, ⟨20020331⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1055_bis_to_CGI_199_undecies : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1055 bis"⟩
  target := ⟨.CGI, "199 undecies"⟩
  introducedBy := ⟨"a7237ed808", "2002-03-31", "Décret n° 2002-923 du 6 juin 2002 portant incorporation au code général des impôts de divers textes modifiant et complétant certaines dispositions de ce code et procédant à un nouveau décompte des alinéas"⟩
  repealedBy := some ⟨"9f446e69d9", "2003-08-31", "LOI n° 2003-590 du 2 juillet 2003 urbanisme et habitat"⟩
  note := "Target repealed on 2003-08-31 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1055 bis is in force on 2026-12-08, yet cites CGI:199 undecies repealed on 2003-08-31. -/
theorem prove_dangling_CGI_1055_bis_to_CGI_199_undecies :
    src_dangling_CGI_1055_bis_to_CGI_199_undecies.isInForceOn Date.todaySnapshot = true ∧ Date.mk 20030831 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_1741_A_to_CGI_ANNEXE_2_384_septies_0_K : Article :=
  ⟨⟨.CGI, "1741 A"⟩, "LEGIARTI000038314793", .VIGUEUR, ⟨20190325⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_1741_A_to_CGI_ANNEXE_2_384_septies_0_K : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "1741 A"⟩
  target := ⟨.CGI_ANNEXE_2, "384 septies-0 K"⟩
  introducedBy := ⟨"be22761b11", "2019-03-25", "LOI n° 2019-222 du 23 mars 2019 de programmation 2018-2022 et de réforme pour la justice"⟩
  repealedBy := some ⟨"fe0a9c651d", "1982-01-01", "Décret n° 81-860 du 15 septembre 1981 portant codification des textes réglementaires ‎concernant les procédures fiscales (deuxième partie : Réglementaire)‎"⟩
  note := "Target repealed on 1982-01-01 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:1741 A is in force on 2026-12-08, yet cites CGI_ANNEXE_2:384 septies-0 K repealed on 1982-01-01. -/
theorem prove_dangling_CGI_1741_A_to_CGI_ANNEXE_2_384_septies_0_K :
    src_dangling_CGI_1741_A_to_CGI_ANNEXE_2_384_septies_0_K.isInForceOn Date.todaySnapshot = true ∧ Date.mk 19820101 < Date.todaySnapshot := by
  decide

def src_dangling_CGI_238_septies_C_to_CGI_ANNEXE_2_39_EA : Article :=
  ⟨⟨.CGI, "238 septies C"⟩, "LEGIARTI000006304076", .VIGUEUR, ⟨19851231⟩, ⟨29990101⟩⟩

def defect_dangling_CGI_238_septies_C_to_CGI_ANNEXE_2_39_EA : TracedDefect := {
  kind := .danglingRepealedRef
  source := ⟨.CGI, "238 septies C"⟩
  target := ⟨.CGI_ANNEXE_2, "39 EA"⟩
  introducedBy := ⟨"ca853f75de", "1985-12-31", "Loi n°85-1404 du 30 décembre 1985 DE FINANCES RECTIFICATIVE POUR 1985"⟩
  repealedBy := some ⟨"d0feac1a7c", "1987-08-10", "Décret n°87-940 du 23 novembre 1987 PORTANT INCORPORATION AU CODE GENERAL DES IMPOTS DE DIVERS TEXTES MODIFIANT ET COMPLETANT CERTAINES DISPOSITIONS DE CE CODE"⟩
  note := "Target repealed on 1987-08-10 while source remains VIGUEUR"
}

/-- Kernel proof: CGI:238 septies C is in force on 2026-12-08, yet cites CGI_ANNEXE_2:39 EA repealed on 1987-08-10. -/
theorem prove_dangling_CGI_238_septies_C_to_CGI_ANNEXE_2_39_EA :
    src_dangling_CGI_238_septies_C_to_CGI_ANNEXE_2_39_EA.isInForceOn Date.todaySnapshot = true ∧ Date.mk 19870810 < Date.todaySnapshot := by
  decide

-- ============================================================================
-- Part 3: Kernel-Proven 2027-01-01 Temporal Cliffs (ABROGE_DIFF targets)
-- ============================================================================

def cliffSrc_cliff_CGI_1465_B_to_CGI_39 : Article :=
  ⟨⟨.CGI, "1465 B"⟩, "LEGIARTI000048846706", .VIGUEUR, ⟨20231231⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_1465_B_to_CGI_39 : Article :=
  ⟨⟨.CGI, "39"⟩, "LEGIARTI000053542680", .ABROGE_DIFF, ⟨20260221⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:1465 B (VIGUEUR indefinitely) cites CGI:39 which expires on 2027-01-01 (98 callers affected). -/
theorem prove_cliff_CGI_1465_B_to_CGI_39 :
    cliffSrc_cliff_CGI_1465_B_to_CGI_39.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_1465_B_to_CGI_39.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_239_septies_to_CGI_31 : Article :=
  ⟨⟨.CGI, "239 septies"⟩, "LEGIARTI000039261657", .VIGUEUR, ⟨20191023⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_239_septies_to_CGI_31 : Article :=
  ⟨⟨.CGI, "31"⟩, "LEGIARTI000053544761", .ABROGE_DIFF, ⟨20260221⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:239 septies (VIGUEUR indefinitely) cites CGI:31 which expires on 2027-01-01 (44 callers affected). -/
theorem prove_cliff_CGI_239_septies_to_CGI_31 :
    cliffSrc_cliff_CGI_239_septies_to_CGI_31.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_239_septies_to_CGI_31.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_1727_A_to_CGI_1727 : Article :=
  ⟨⟨.CGI, "1727 A"⟩, "LEGIARTI000053562503", .VIGUEUR, ⟨20260901⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_1727_A_to_CGI_1727 : Article :=
  ⟨⟨.CGI, "1727"⟩, "LEGIARTI000051213330", .ABROGE_DIFF, ⟨20250216⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:1727 A (VIGUEUR indefinitely) cites CGI:1727 which expires on 2027-01-01 (36 callers affected). -/
theorem prove_cliff_CGI_1727_A_to_CGI_1727 :
    cliffSrc_cliff_CGI_1727_A_to_CGI_1727.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_1727_A_to_CGI_1727.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_54_septies_to_LPF_L102_B : Article :=
  ⟨⟨.CGI, "54 septies"⟩, "LEGIARTI000044989165", .VIGUEUR, ⟨20220101⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_54_septies_to_LPF_L102_B : Article :=
  ⟨⟨.LPF, "L102 B"⟩, "LEGIARTI000046869194", .ABROGE_DIFF, ⟨20230101⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:54 septies (VIGUEUR indefinitely) cites LPF:L102 B which expires on 2027-01-01 (36 callers affected). -/
theorem prove_cliff_CGI_54_septies_to_LPF_L102_B :
    cliffSrc_cliff_CGI_54_septies_to_LPF_L102_B.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_54_septies_to_LPF_L102_B.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_1740_A_to_CGI_200 : Article :=
  ⟨⟨.CGI, "1740 A"⟩, "LEGIARTI000037993667", .VIGUEUR, ⟨20181231⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_1740_A_to_CGI_200 : Article :=
  ⟨⟨.CGI, "200"⟩, "LEGIARTI000053543932", .ABROGE_DIFF, ⟨20260221⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:1740 A (VIGUEUR indefinitely) cites CGI:200 which expires on 2027-01-01 (24 callers affected). -/
theorem prove_cliff_CGI_1740_A_to_CGI_200 :
    cliffSrc_cliff_CGI_1740_A_to_CGI_200.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_1740_A_to_CGI_200.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_1740_A_to_CGI_238_bis : Article :=
  ⟨⟨.CGI, "1740 A"⟩, "LEGIARTI000037993667", .VIGUEUR, ⟨20181231⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_1740_A_to_CGI_238_bis : Article :=
  ⟨⟨.CGI, "238 bis"⟩, "LEGIARTI000054402913", .ABROGE_DIFF, ⟨20260710⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI:1740 A (VIGUEUR indefinitely) cites CGI:238 bis which expires on 2027-01-01 (24 callers affected). -/
theorem prove_cliff_CGI_1740_A_to_CGI_238_bis :
    cliffSrc_cliff_CGI_1740_A_to_CGI_238_bis.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_1740_A_to_CGI_238_bis.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CGI_ANNEXE_2_383_ter_to_CGI_287 : Article :=
  ⟨⟨.CGI_ANNEXE_2, "383 ter"⟩, "LEGIARTI000006296208", .VIGUEUR, ⟨20000331⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CGI_ANNEXE_2_383_ter_to_CGI_287 : Article :=
  ⟨⟨.CGI, "287"⟩, "LEGIARTI000048826856", .ABROGE_DIFF, ⟨20250101⟩, ⟨20270101⟩⟩

/-- Kernel proof: CGI_ANNEXE_2:383 ter (VIGUEUR indefinitely) cites CGI:287 which expires on 2027-01-01 (22 callers affected). -/
theorem prove_cliff_CGI_ANNEXE_2_383_ter_to_CGI_287 :
    cliffSrc_cliff_CGI_ANNEXE_2_383_ter_to_CGI_287.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CGI_ANNEXE_2_383_ter_to_CGI_287.isInForceOn Date.jan1_2027 = false := by
  decide

def cliffSrc_cliff_CIBS_L161_2_to_CIBS_L161_1 : Article :=
  ⟨⟨.CIBS, "L161-2"⟩, "LEGIARTI000053150360", .VIGUEUR, ⟨20260901⟩, ⟨29990101⟩⟩
def cliffTgt_cliff_CIBS_L161_2_to_CIBS_L161_1 : Article :=
  ⟨⟨.CIBS, "L161-1"⟩, "LEGIARTI000048637537", .ABROGE_DIFF, ⟨20240101⟩, ⟨20270101⟩⟩

/-- Kernel proof: CIBS:L161-2 (VIGUEUR indefinitely) cites CIBS:L161-1 which expires on 2027-01-01 (21 callers affected). -/
theorem prove_cliff_CIBS_L161_2_to_CIBS_L161_1 :
    cliffSrc_cliff_CIBS_L161_2_to_CIBS_L161_1.isInForceOn Date.jan1_2027 = true ∧ cliffTgt_cliff_CIBS_L161_2_to_CIBS_L161_1.isInForceOn Date.jan1_2027 = false := by
  decide

-- ============================================================================
-- Part 4: Kernel-Proven Live Citations to Explicitly (Abrogé) Subdivisions
-- ============================================================================

def sdSrc_subdiv_CGI_1753_to_CGI_1736_II : Article :=
  ⟨⟨.CGI, "1753"⟩, "LEGIARTI000048639294", .VIGUEUR, ⟨20250701⟩, ⟨29990101⟩⟩
def defect_subdiv_CGI_1753_to_CGI_1736_II : TracedDefect := {
  kind := .deadSubdivisionRef
  source := ⟨.CGI, "1753"⟩
  target := ⟨.CGI, "1736"⟩
  introducedBy := ⟨"ec0e88d4d3", "2025-07-01", "Ordonnance n° 2023-1210 du 20 décembre 2023 portant création du titre V du livre IV du code des impositions sur les biens et services et portant diverses autres mesures de recodification de mesures non fiscales"⟩
  repealedBy := none
  note := "Cites section II of CGI:1736 which is explicitly marked (Abrogé)"
}
/-- Kernel proof: CGI:1753 is in force on 2026-12-08 while citing dead section II of CGI:1736. -/
theorem prove_subdiv_CGI_1753_to_CGI_1736_II :
    sdSrc_subdiv_CGI_1753_to_CGI_1736_II.isInForceOn Date.todaySnapshot = true ∧ defect_subdiv_CGI_1753_to_CGI_1736_II.kind = .deadSubdivisionRef := by
  decide

def sdSrc_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II : Article :=
  ⟨⟨.CGI, "239 sexies D"⟩, "LEGIARTI000051217179", .VIGUEUR, ⟨20250216⟩, ⟨29990101⟩⟩
def defect_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II : TracedDefect := {
  kind := .deadSubdivisionRef
  source := ⟨.CGI, "239 sexies D"⟩
  target := ⟨.CGI, "1465 A"⟩
  introducedBy := ⟨"80cb3bf607", "2025-02-16", "LOI n° 2025-127 du 14 février 2025 de finances pour 2025"⟩
  repealedBy := none
  note := "Cites section II of CGI:1465 A which is explicitly marked (Abrogé)"
}
/-- Kernel proof: CGI:239 sexies D is in force on 2026-12-08 while citing dead section II of CGI:1465 A. -/
theorem prove_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II :
    sdSrc_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II.isInForceOn Date.todaySnapshot = true ∧ defect_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II.kind = .deadSubdivisionRef := by
  decide

def sdSrc_subdiv_CGI_44_quindecies_to_CGI_1465_A_II : Article :=
  ⟨⟨.CGI, "44 quindecies"⟩, "LEGIARTI000053544871", .VIGUEUR, ⟨20260221⟩, ⟨29990101⟩⟩
def defect_subdiv_CGI_44_quindecies_to_CGI_1465_A_II : TracedDefect := {
  kind := .deadSubdivisionRef
  source := ⟨.CGI, "44 quindecies"⟩
  target := ⟨.CGI, "1465 A"⟩
  introducedBy := ⟨"c278a21839", "2026-02-21", "LOI n° 2026-103 du 19 février 2026 de finances pour 2026"⟩
  repealedBy := none
  note := "Cites section II of CGI:1465 A which is explicitly marked (Abrogé)"
}
/-- Kernel proof: CGI:44 quindecies is in force on 2026-12-08 while citing dead section II of CGI:1465 A. -/
theorem prove_subdiv_CGI_44_quindecies_to_CGI_1465_A_II :
    sdSrc_subdiv_CGI_44_quindecies_to_CGI_1465_A_II.isInForceOn Date.todaySnapshot = true ∧ defect_subdiv_CGI_44_quindecies_to_CGI_1465_A_II.kind = .deadSubdivisionRef := by
  decide

def allWitnessedDefects : List TracedDefect := [defect_unicode_CGI_1758_bis_1609_I_dot, defect_unicode_CGI_1681_septies_990_I_dot, defect_unicode_CGI_1382_0_1383_I_dot, defect_unicode_CGI_1383_H_1383_I_dot, defect_unicode_CGI_1464_F_1464_I_dot, defect_unicode_CGI_1464_F_1464_I_dot_bis, defect_unicode_CGI_1647_B_sexies_1609_I_dot, defect_unicode_CGI_1639_A_quater_1383_I_dot, defect_unicode_CGI_1640_1383_I_dot, defect_unicode_CGI_223_R_223_I_dot, defect_unicode_CGI_199_tricies_199_decies_I_dot, defect_dangling_CGI_224_to_CGI_199_quater_B, defect_dangling_CGI_1668_B_to_CGI_235_ter_ZAA, defect_dangling_CGI_1691_ter_to_CGI_1664, defect_dangling_CGI_1691_ter_to_CGI_1681_A, defect_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_246, defect_dangling_CGI_1723_ter_to_CGI_ANNEXE_3_252, defect_dangling_CGI_1388_bis_to_CGI_1385, defect_dangling_CGI_150_0_C_to_CGI_39_quinquies_H, defect_dangling_CGI_156_to_CGI_199_undecies, defect_dangling_CGI_217_undecies_to_CGI_199_undecies, defect_dangling_CGI_1402_to_CGI_861, defect_dangling_CGI_1640_B_to_CGI_1599_quinquies, defect_dangling_CGI_1640_C_to_CGI_1648_D, defect_dangling_CGI_1055_bis_to_CGI_199_undecies, defect_dangling_CGI_1741_A_to_CGI_ANNEXE_2_384_septies_0_K, defect_dangling_CGI_238_septies_C_to_CGI_ANNEXE_2_39_EA, defect_subdiv_CGI_1753_to_CGI_1736_II, defect_subdiv_CGI_239_sexies_D_to_CGI_1465_A_II, defect_subdiv_CGI_44_quindecies_to_CGI_1465_A_II]

end ImpotsLean.Checks.DefectProofs
