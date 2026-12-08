/-
  ImpotsLean.Checks.FuzzRunner
  Batch stdin/stdout evaluator for differential verification of all formalized
  2026 French tax rule modules (CGI, CIBS, LPF):
    - IR, IS, IFI, MICRO (original 4 domains, 10,526 cases)
    - TVA, DMTO, AV, LMNP, DIR, TS, CRYPTO, MALUS, LPF (9 new domains, +10,000 cases)
-/

import ImpotsLean.Rules.ImpotSurLeRevenu
import ImpotsLean.Rules.ImpotSurLesSocietes
import ImpotsLean.Rules.IFI
import ImpotsLean.Rules.MicroEntrepriseTVA
import ImpotsLean.Rules.TVA
import ImpotsLean.Rules.DMTO
import ImpotsLean.Rules.AssuranceVieDonations
import ImpotsLean.Rules.LMNPFoncier
import ImpotsLean.Rules.DirigeantSASUEURL
import ImpotsLean.Rules.TaxeSalaires
import ImpotsLean.Rules.CryptoPlusValues
import ImpotsLean.Rules.CIBSMalusEco
import ImpotsLean.Rules.LPFPrescriptionPenalites

open ImpotsLean.Rules.IR
open ImpotsLean.Rules.IS
open ImpotsLean.Rules.IFI
open ImpotsLean.Rules.MicroTVA
open ImpotsLean.Rules.TVA
open ImpotsLean.Rules.DMTO
open ImpotsLean.Rules.AssuranceVie
open ImpotsLean.Rules.DroitsSuccession
open ImpotsLean.Rules.LMNPFoncier
open ImpotsLean.Rules.Dirigeant
open ImpotsLean.Rules.TaxeSalaires
open ImpotsLean.Rules.Crypto
open ImpotsLean.Rules.CIBSMalus
open ImpotsLean.Rules.LPF

namespace ImpotsLean.Checks.FuzzRunner

private def bool01 (b : Bool) : Nat := if b then 1 else 0

private def parseSituation : String → Option SituationFamiliale
  | "celibataire" | "0" => some .celibataire
  | "couple"      | "1" => some .couple
  | "parentIsole" | "2" => some .parentIsole
  | _                   => none

private def parseDomicile : String → Option DomicileFiscal
  | "metropole" | "0"        => some .metropole
  | "dom30" | "dom30Pct" | "1" => some .dom30Pct
  | "dom40" | "dom40Pct" | "2" => some .dom40Pct
  | _                        => none

private def parseBool : String → Option Bool
  | "1" | "true"  | "True"  => some true
  | "0" | "false" | "False" => some false
  | _                       => none

private def parseActivite : String → Option ActiviteMicro
  | "bicVente"                   | "0" => some .bicVente
  | "bicService"                 | "1" => some .bicService
  | "bicMeubleTourismeNonClasse" | "2" => some .bicMeubleTourismeNonClasse
  | "bnc"                        | "3" => some .bnc
  | _                                  => none

private def optToExcept {α : Type} (o : Option α) (err : String) : Except String α :=
  match o with
  | some x => .ok x
  | none   => .error err

private def evalIR (rStr sitStr domStr qStr : String) : Except String String := do
  let r ← optToExcept rStr.toNat? s!"invalid IR income: {rStr}"
  let sit ← optToExcept (parseSituation sitStr) s!"invalid situation: {sitStr}"
  let dom ← optToExcept (parseDomicile domStr) s!"invalid domicile: {domStr}"
  let qParts ← optToExcept qStr.toNat? s!"invalid qParts: {qStr}"
  let p := cgi197_2026
  let brut := impotBrutCentimes p r qParts
  let plaf := plafondQFCentimes p sit qParts
  let afterQF := impotApresPlafonnementCentimes p sit r qParts
  let redDom := reductionDomCentimes dom afterQF
  let afterDom := afterQF - redDom
  let dec := decoteCentimes p sit afterDom
  let netComplet := impotNetCompletCentimes p sit dom r qParts
  let cehr := cehrCentimes sit r
  let total := netComplet + cehr
  return s!"IR {brut} {plaf} {afterQF} {redDom} {dec} {netComplet} {cehr} {total}"

private def evalIS (bStr caStr pmeStr : String) : Except String String := do
  let benefice ← optToExcept bStr.toNat? s!"invalid IS benefice: {bStr}"
  let ca ← optToExcept caStr.toNat? s!"invalid IS ca: {caStr}"
  let pmeFlag ← optToExcept (parseBool pmeStr) s!"invalid IS pmeFlag: {pmeStr}"
  let elig := isEligiblePme ca pmeFlag
  let isVal := isCentimes benefice ca pmeFlag
  let isStd := isStandardCentimes benefice
  let csis := contributionSocialeISCentimes (isVal / 100) ca
  let total := isVal + csis
  return s!"IS {bool01 elig} {isVal} {isStd} {csis} {total}"

private def evalIFI (pStr : String) : Except String String := do
  let p ← optToExcept pStr.toNat? s!"invalid IFI patrimoine: {pStr}"
  return s!"IFI {ifiBrutTenThousandths p} {ifiDecoteTenThousandths p} {ifiNetTenThousandths p} {ifiNetCentimes p}"

private def evalMicro (actStr caPrevStr caCurrStr : String) : Except String String := do
  let act ← optToExcept (parseActivite actStr) s!"invalid MICRO activite: {actStr}"
  let caPrev ← optToExcept caPrevStr.toNat? s!"invalid MICRO caPrev: {caPrevStr}"
  let caCurr ← optToExcept caCurrStr.toNat? s!"invalid MICRO caCurr: {caCurrStr}"
  return s!"MICRO {bool01 (eligibleMicro2026 act caPrev)} {abattementEuros act caCurr} {beneficeImposableMicro act caCurr} {bool01 (eligibleFranchiseTVA .biensEtHebergement caPrev caCurr)} {bool01 (eligibleFranchiseTVA .prestationsServices caPrev caCurr)}"

private def evalTVA (tStr htStr : String) : Except String String := do
  let ht ← optToExcept htStr.toNat? "bad ht"
  let t : TauxTVA := match tStr with
    | "0" => .normal20 | "1" => .intermediaire10 | "2" => .reduit55 | "3" => .superReduit21
    | "4" => .domNormal85 | _ => .exonere0
  return s!"TVA {tvaFromHTCentimes t ht} {ttcFromHT_TT t ht / 100}"

private def evalDMTO (regStr prixStr : String) : Except String String := do
  let prix ← optToExcept prixStr.toNat? "bad prix"
  let reg : RegimeAcquisition := match regStr with
    | "0" => .ancienDept500 | "1" => .ancienDept450 | "2" => .ancienDept380 | _ => .neufVEFA
  return s!"DMTO {dmtoTaxCentimes reg prix} {csiCentimes prix} {emolumentsTTCCentimes prix} {fraisNotaireTotalCentimes reg prix}"

private def evalAV (primesStr gainsStr abStr : String) : Except String String := do
  let primes ← optToExcept primesStr.toNat? "bad primes"
  let gains ← optToExcept gainsStr.toNat? "bad gains"
  let ab ← optToExcept abStr.toNat? "bad ab"
  return s!"AV {taxe990ICentimes (primes + gains)} {taxe757BCentimes .ligneDirecte primes ab}"

private def evalTS (remStr assocStr : String) : Except String String := do
  let rem ← optToExcept remStr.toNat? "bad rem"
  let assoc ← optToExcept (parseBool assocStr) "bad assoc"
  let brutEur := taxeSalairesBruteIndivTT .metropole rem / 10000
  return s!"TS {taxeSalairesBruteIndivTT .metropole rem / 100} {taxeSalairesNetteCentimes brutEur assoc}"

private def evalCrypto (cessStr acqStr valStr tmiStr : String) : Except String String := do
  let cess ← optToExcept cessStr.toNat? "bad cess"
  let acq ← optToExcept acqStr.toNat? "bad acq"
  let val ← optToExcept valStr.toNat? "bad val"
  let tmi ← optToExcept tmiStr.toNat? "bad tmi"
  let pv := plusValueCryptoEuros cess acq val
  return s!"CRYPTO {pv} {taxeCryptoPFUCentimes pv} {taxeCryptoBaremeCentimes pv tmi}"

private def evalMalus (co2Str kgStr enfStr evStr : String) : Except String String := do
  let co2 ← optToExcept co2Str.toNat? "bad co2"
  let kg ← optToExcept kgStr.toNat? "bad kg"
  let enf ← optToExcept enfStr.toNat? "bad enf"
  let ev ← optToExcept (parseBool evStr) "bad ev"
  return s!"MALUS {malusCO2_2026 co2 enf ev} {malusMasse_2026 kg enf ev} {malusTotal2026 co2 kg enf ev}"

private def evalLPF (droitsStr moisStr modeStr circStr : String) : Except String String := do
  let d ← optToExcept droitsStr.toNat? "bad droits"
  let m ← optToExcept moisStr.toNat? "bad mois"
  let mode : ModeRegularisation := match modeStr with
    | "1" => .pendantControleL62 | "2" => .spontanee1727V | _ => .aucune
  let circ : CirconstanceControle := match circStr with
    | "1" => .depotTardifSansMD | "2" => .manquementDelibere | "3" => .activiteOcculte | "4" => .manoeuvreFrauduleuse | _ => .standard
  return s!"LPF {delaiRepriseAnnees .irIs circ} {interetsRetardCentimes d m mode circ} {majorationCentimes d circ} {coutTotalPenalitesCentimes d m mode circ}"

private def evalLine (rawLine : String) : Option (Except String String) :=
  let trimmed := rawLine.trimAscii.toString
  if trimmed.isEmpty || trimmed.startsWith "#" then none
  else
    let tokens := (trimmed.splitOn " ").filter (fun s => !s.isEmpty)
    some <| match tokens with
      | ["IR", r, s, d, q] => evalIR r s d q
      | ["IS", b, c, p] => evalIS b c p
      | ["IFI", p] => evalIFI p
      | ["MICRO", a, c] => evalMicro a c c
      | ["MICRO", a, cp, cc] => evalMicro a cp cc
      | ["TVA", t, h] => evalTVA t h
      | ["DMTO", r, p] => evalDMTO r p
      | ["AV", p, g, a] => evalAV p g a
      | ["TS", r, a] => evalTS r a
      | ["CRYPTO", c, a, v, t] => evalCrypto c a v t
      | ["MALUS", c, k, e, v] => evalMalus c k e v
      | ["LPF", d, m, mo, ci] => evalLPF d m mo ci
      | _ => .error s!"unrecognized test line: {trimmed}"

end ImpotsLean.Checks.FuzzRunner

def main : IO UInt32 := do
  let stdin ← IO.getStdin
  let stdout ← IO.getStdout
  let stderr ← IO.getStderr
  let input ← stdin.readToEnd
  let lines := input.splitOn "\n"
  let mut errCount : Nat := 0
  let mut batch : Array String := Array.mkEmpty 512
  for line in lines do
    match ImpotsLean.Checks.FuzzRunner.evalLine line with
    | none => pure ()
    | some (.ok out) =>
        batch := batch.push out
        if batch.size ≥ 512 then
          stdout.putStr (String.intercalate "\n" batch.toList ++ "\n")
          batch := Array.mkEmpty 512
    | some (.error msg) =>
        errCount := errCount + 1
        stderr.putStrLn s!"ERR: {msg}"
  if !batch.isEmpty then
    stdout.putStr (String.intercalate "\n" batch.toList ++ "\n")
  stdout.flush
  return if errCount == 0 then 0 else 1
