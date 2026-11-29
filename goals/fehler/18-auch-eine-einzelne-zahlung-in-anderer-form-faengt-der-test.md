# Fehler Goal 18: Auch eine einzelne Zahlung in anderer Form fängt der Test

## Status
ACTIVE

## Active Objective
`test/no-customer-revenue.test.ts` meldet seit fehler 16 eine einzelne Zahlung nur in der Form „eine (fremde) Zahlung über
<Betrag>“ (`SINGLE_BEFORE`, `test/no-customer-revenue.test.ts:100`). Steht dieselbe Aussage in anderer Beugung, mit anderem Wort
oder mit anderem Anschluss in einem Absatz ohne Kundenmuster, geht der Betrag durch, weil `über` in `ALLOWED_BEFORE` steht und
`von` nur ein Füllwort von `LINK` ist: „nach einer fremden Zahlung über <Betrag>“, „eine fremde Zahlung von <Betrag>“, „eine
Aufladung über <Betrag>“ und „die einzige Zahlung über <Betrag>“. Nach diesem Goal meldet der Test einen Betrag hinter einer
einzelnen Zahlung mit „eine“, „einer“, „die einzige“ oder „der einzigen“, mit oder ohne „fremde“ oder „fremden“, mit den Wörtern
„Zahlung“, „Aufladung“ und „Überweisung“ und den Anschlüssen „über“, „von“ und „in Höhe von“; Schwellen, Verneinungen und die
Beschreibung einer Stufe des Produkts mit Bonus bleiben ohne Treffer. Rollout: keiner (`test/**`).
Leitzahl: Formen einer einzelnen Zahlung mit Betrag, die der Test durchlässt, Ziel 0 (heute 4 bekannte).
Widerlegt, wenn eine Kopie des Tests am Kopf von `dev` „eine Aufladung über“ mit erfundenem Betrag schon meldet.
MVP: Funktion, weil das Repo öffentlich ist (Grundregel 8) und ein Betrag einer einzelnen Zahlung in anderer Form sonst mit dem
nächsten Bericht nach `dev` kommt.

## Voraussetzungen
- fehler Goal 17 DONE

## Kontext für den Maker
- Ziel in einem Satz: Wer das öffentliche Repo liest, erfährt nie, wie viel ein einzelner Kunde gezahlt hat, gleich ob der Bericht
  von „einer Zahlung“, „einer Aufladung“ oder „der einzigen Überweisung“ spricht.
- Was danach schneller zu mehr zahlenden fremden Automatons führt: Ein Betreiber, der seine eigene Zahlung im Repo eines Anbieters
  wiederfindet, kommt nicht; der Test hält das für jeden künftigen Bericht, ohne dass eine Linse an jede Beugung denken muss.
- Quelle: `ROADMAP.md`, Topic `fehler`, Glied 18 (Tech Lead 29.11.2026, PRO-33157 aus der Triage PRO-33145, Glied 1). Übernimmt
  `goals/_vorschlaege/fehler-kritik-2026-11-28-1.md`. Vorgänger `goals/fehler/16-auch-eine-einzelne-zahlung-und-eine-summe-ohne-zaehlung-faengt-der-test.md`
  (DONE), dessen Regeln `SINGLE_BEFORE`, `TOTAL_BEFORE` und `TOTAL_COUNT` unverändert bleiben.
- Gemessen vor dem Schreiben (Tech Lead, 29.11.2026, Kopie des Tests in einem Worktree von `dev` an `83a9bf0`, nicht committet):
  Der Test, wie er ist, gibt für die vier Sätze aus dem Vorschlag mit erfundenem Betrag je `[]` aus. Mit der Regel aus Entscheidung 1
  allein meldet der Scan über die echten Dateien genau
  `goals/kunden/19-bringen-der-befehl-zum-update-und-die-stufe-1-usd-eine-zahlung.md:38`, den Absatz mit „Eine Aufladung von 5 USD mit
  Bonus zählt nie.“, also die Beschreibung der Stufe des Produkts und keinen Betrag eines Kunden. Mit der Ausnahme aus Entscheidung 2
  dazu meldet er nichts, und die vier Sätze sowie „eine Überweisung in Höhe von“ werden je `[1]`, „jede Aufladung über 5 USD“, „keine
  Überweisung von 5 USD“ und „Eine Aufladung von 5 USD mit Bonus“ bleiben `[]`.
- **Entscheidungen des Tech Lead (29.11.2026).** Der Maker schreibt jede davon mit Grund als Zeile `- <JJJJ-MM-TT>, fehler 18: …` in
  `goals/fehler/ANNAHMEN.md`.
  1. **Eine einzelne Zahlung hat viele Formen:** Eine neue Konstante `SINGLE_PAYMENT_BEFORE` in `test/no-customer-revenue.test.ts`
     trifft den Text direkt vor dem Betrag, wenn er auf `(eine|einer|die einzige|der einzigen)( fremden?)? (Zahlung|Aufladung|Überweisung)
     (über|von|in Höhe von) ` endet, groß oder klein geschrieben, mit Wortanfang vor dem ersten Wort (`(?<![\p{L}\p{N}_])`, wie in
     `SINGLE_BEFORE`), damit „keine“ nie als „eine“ gilt. Ein Betrag dahinter zählt wie „1 über“, mit oder ohne Kundenmuster im Absatz.
     Der Eintrag für „eine (fremde) Zahlung über“ in `SINGLE_BEFORE` darf in der neuen Konstante aufgehen; jede bestehende Erwartung des
     Tests bleibt Zeichen für Zeichen.
  2. **Eine Stufe des Produkts mit Bonus ist kein Betrag eines Kunden:** Steht direkt hinter dem Betrag „ mit Bonus“ oder „ mit dem
     Bonus“ (`PRODUCT_TIER_AFTER`), meldet `SINGLE_PAYMENT_BEFORE` ihn nicht, denn so beschreiben Goal-Dateien die Stufen von `/pay/<n>/`
     (kunden 19 Zeile 38). Die Ausnahme gilt nur direkt hinter dem Betrag: „Eine Aufladung von 5 USD kam an, mit Bonus.“ bleibt ein
     Treffer. kunden 19 ist DONE und bleibt unverändert.
  3. **Schwellen und Verneinungen bleiben erlaubt:** „jede Aufladung über“, „keine Überweisung von“, die Mehrzahl („Aufladungen über“)
     und Schwellen wie „ab“ oder „unter“ treffen die neue Konstante nicht, so wie in fehler 16.
  4. **Weitere Formen sind ein Vorschlag, kein Done-Punkt:** Ein anderes Eigenschaftswort als „fremde“ („eine direkte Überweisung“)
     und ein Füllwort zwischen Anschluss und Betrag („von genau“, „über etwa“) bleiben in diesem Goal ohne Treffer, weil kunden 19
     Zeile 40 mit „eine direkte Überweisung von genau 1 USDC“ die Stufe 1 beschreibt und eine breitere Regel dort ohne Grund träfe.
     Findet der Maker eine solche Form mit echtem Betrag, legt er einen Vorschlag `goals/_vorschlaege/fehler-<JJJJ-MM-TT>-<n>.md` an.
  5. **Ein echter Treffer wird maskiert wie in fehler 16:** Meldet der Scan nach dem Bau eine Stelle, die seit `83a9bf0` nach `dev`
     kam, maskiert der Maker den Betrag als `*.**`, sonst Zeichen für Zeichen gleich, auch in einer Datei mit Status DONE (Grundregel 8
     geht dem Einfrieren vor, fehler 16 Entscheidung 3), und trägt Pfad und Zeile ohne Betrag in die Zeile vom 2026-11-27 in
     `goals/RISIKEN.md` nach. Liegt die Stelle in `ROADMAP.md`, `STATE.md` oder `docs/kette.md`, fragt er den Tech Lead auf dem Topic
     mit Datei und Zeile.
- **Gegenprobe in beide Richtungen** (Grundregel 3), nur erfundene Beträge, je Satz eine Zeile `expect(customerAmountLines("…")).toEqual(…);`
  in einem neuen `it`. Als Treffer (`[1]`) mindestens: „Bei uns kam nach einer fremden Zahlung über 3,21 USD nichts mehr.“, „Es kam
  eine fremde Zahlung von 3,21 USD an.“, „Es kam eine Aufladung über 3,21 USD an.“, „Das war die einzige Zahlung über 3,21 USD.“, „Wir
  sahen in der Woche nach der einzigen Überweisung in Höhe von 3,21 USD nichts mehr.“ und „Eine Aufladung von 5 USD kam an, mit Bonus.“.
  Ohne Treffer (`[]`): „Bonus auf jede Aufladung über 5 USD“, „Es kam keine Überweisung von 5 USD.“, „Eine Aufladung von 5 USD mit Bonus
  zählt nie.“ und „Es kam eine Aufladung über *.** USD an.“. Jede neue Erwartung einmal rot sehen (Regel kurz entschärfen, Lauf,
  zurück); die Zeile im Progress Log nennt, womit, und Datei und Zeile jedes echten Treffers, nie Beträge.
- **Was mitzieht.** Vor dem Bau die Prüfbefehle ohne Netz der Goals mit Status `DONE`, die den Test nennen
  (`grep -l 'no-customer-revenue' goals/*/[0-9]*.md`, heute fehler 14 und 16), einmal am Kopf von `dev` fahren und nach dem Bau
  erneut. Ein fremder roter Prüfbefehl geht mit Befehl und beiden Ausgaben ohne Betrag als Frage an den Tech Lead auf dem Topic.
- Zugang und Werkzeuge: Node 22 vorn im `PATH` (`PATH=/usr/bin:$PATH`), `check` und vitest im Vordergrund mit eigenem Timeout, neue
  Dateien vor dem lokalen `check` stagen. Kein Zugriff auf die Produktion nötig. Code, Bezeichner, Testnamen und Ausgaben englisch.
  Kein Betrag je Kunde und keine Uhrzeit einer Aufladung in Commit-Text, PR-Text, Kommentar oder Progress Log.

## Done Condition
- [x] `test/no-customer-revenue.test.ts` meldet einen Betrag hinter einer einzelnen Zahlung in jeder Form aus Entscheidung 1 und lässt
      Schwellen, Verneinungen und eine Stufe mit Bonus durch; die neuen Treffer waren vor der Änderung rot.
      MVP: Funktion, weil der Test heute vier bekannte Formen einer einzelnen Zahlung mit Betrag durchlässt.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/no-customer-revenue.test.ts` muss Exit-Code 0 haben.
      Prüfung: `f=test/no-customer-revenue.test.ts; for t in 'nach einer fremden Zahlung über 3,21 USD' 'eine fremde Zahlung von 3,21 USD' 'eine Aufladung über 3,21 USD' 'die einzige Zahlung über 3,21 USD' 'der einzigen Überweisung in Höhe von 3,21 USD' 'Eine Aufladung von 5 USD kam an, mit Bonus.'; do grep -F "$t" "$f" | grep -qF 'toEqual([1])' || echo "kein Treffer: $t"; done` muss nichts ausgeben.
      Prüfung: `f=test/no-customer-revenue.test.ts; for t in 'jede Aufladung über 5 USD' 'keine Überweisung von 5 USD' 'Eine Aufladung von 5 USD mit Bonus zählt nie.' 'eine Aufladung über *.** USD'; do grep -F "$t" "$f" | grep -qF 'toEqual([])' || echo "Treffer: $t"; done` muss nichts ausgeben.
      Prüfung: `grep -cE '^const (SINGLE_PAYMENT_BEFORE|PRODUCT_TIER_AFTER)\b' test/no-customer-revenue.test.ts` muss genau 2 ausgeben.
- [x] Der Scan über die echten Berichte bleibt grün, ohne dass kunden 19 sich ändert, und jede maskierte Stelle steht in `goals/RISIKEN.md`.
      MVP: Funktion, weil eine Ausnahme für die Stufe mit Bonus sonst nur durch eine Änderung an einer eingefrorenen Datei grün würde.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/no-customer-revenue.test.ts -t 'finds no amount of a single customer in the reports about customers'` muss Exit-Code 0 haben.
      Prüfung: `git diff --name-only $(git merge-base origin/dev HEAD) HEAD -- goals/kunden/19-bringen-der-befehl-zum-update-und-die-stufe-1-usd-eine-zahlung.md | wc -l` muss 0 ausgeben.
      Prüfung: `git diff --numstat $(git merge-base origin/dev HEAD) HEAD -- docs/kunden docs/richtung goals/kunden | awk '$1!=$2' | wc -l` muss 0 ausgeben.
      Prüfung: `n=$(git diff --name-only $(git merge-base origin/dev HEAD) HEAD -- docs/kunden docs/richtung goals/kunden | wc -l); r=$(git diff --name-only $(git merge-base origin/dev HEAD) HEAD -- goals/RISIKEN.md | wc -l); [ "$n" -eq 0 ] || [ "$r" -eq 1 ] && echo stimmig || echo unstimmig` muss genau `stimmig` ausgeben.
- [ ] Die Entscheidungen stehen in `goals/fehler/ANNAHMEN.md`, der Diff bleibt in den Pfaden dieses Goals, kein Test fällt weg.
      MVP: Funktion, weil das nächste Glied wissen muss, warum „mit Bonus“ hinter dem Betrag keine einzelne Zahlung ist.
      Prüfung: `grep -cE '^- [0-9]{4}-[0-9]{2}-[0-9]{2}, fehler 18: ' goals/fehler/ANNAHMEN.md` muss mindestens 5 ausgeben.
      Prüfung: `git diff --name-only $(git merge-base origin/dev HEAD) HEAD | grep -vE '^(test/no-customer-revenue\.test\.ts|goals/fehler/.*|goals/RISIKEN\.md|goals/[a-z]+/ANNAHMEN\.md|goals/_vorschlaege/fehler-[0-9-]+\.md|docs/kunden/.*|docs/richtung/.*|goals/kunden/[0-9].*)$' | wc -l` muss 0 ausgeben.
      Prüfung: `git diff --diff-filter=D --name-only $(git merge-base origin/dev HEAD) HEAD -- test goals | wc -l` muss 0 ausgeben.
- [x] `check` ist grün.
      Prüfung: `PATH=/usr/bin:$PATH node scripts/check.mjs` muss Exit-Code 0 haben.
- [x] Ein Betrag in Markdown-Hervorhebung direkt um den Betrag (`**…**`, `__…__`, Backticks) zählt wie derselbe Betrag ohne
      Hervorhebung, mit und ohne Kundenmuster; die Ausnahme hinter einem benannten Test (`.test.ts` (…)) und die Maske `*.**` bleiben,
      die neuen Treffer waren vor der Änderung rot (Kritik Tech Lead, 2026-11-29).
      MVP: Funktion, weil `AMOUNT` heute keinen Betrag direkt hinter `*` erkennt und Backticks vor dem Betrag jedes `… über $` brechen:
      „Kunde 2 zahlte **20 USD**.“ und „Es kam eine Aufladung über **3,21 USD** an.“ gaben in einer Kopie des Tests am Kopf `d14463a`
      je `[]` aus, und die Berichte unter `docs/kunden/` und `goals/kunden/` setzen Beträge fett und in Backticks. Eine Kopie, die nur
      die Zeichen direkt um den Betrag entfernt, meldete im Scan über die echten Dateien nichts; wer alle Backticks des Absatzes
      entfernt, bricht die Ausnahme hinter `.test.ts` und trifft `goals/kunden/05-warum-kunde-1-nach-unserer-402-nicht-auflaedt.md:124`.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/no-customer-revenue.test.ts` muss Exit-Code 0 haben.
      Prüfung: `f=test/no-customer-revenue.test.ts; for t in 'Kunde 2 zahlte **20 USD**.' 'Kunde 4 gab __7 USD__ aus.' 'Es kam eine Aufladung über **3,21 USD** an.'; do grep -F "$t" "$f" | grep -qF 'toEqual([1])' || echo "kein Treffer: $t"; done` muss nichts ausgeben.
      Prüfung: `grep -P 'Es kam eine Aufladung über \x603,21 USD\x60 an\.' test/no-customer-revenue.test.ts | grep -cF 'toEqual([1])'` muss genau 1 ausgeben.
      Prüfung: `grep -F 'Bonus auf jede Aufladung über **5 USD**' test/no-customer-revenue.test.ts | grep -cF 'toEqual([])'` muss genau 1 ausgeben.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/no-customer-revenue.test.ts -t 'finds no amount of a single customer in the reports about customers'` muss Exit-Code 0 haben.
- [ ] goal-verifier PASS (K und B)

## Acceptance Criteria
- [ ] Ein neuer Bericht mit „nach einer fremden Aufladung von 9 USD“ oder „die einzige Überweisung über 9 USD“ macht `check` rot.
- [ ] „jede Aufladung über 5 USD“, „keine Zahlung von 5 USD“ und „eine Aufladung von 5 USD mit Bonus“ machen `check` nicht rot.
- [ ] Kein Gedankenstrich, keine Wallet-Adresse und keine IP eines Kunden, kein Betrag je Kunde und keine Uhrzeit einer Aufladung in
      Commit, PR, Kommentar oder Progress Log.

## Deny List
- `loop.yaml`, `gate.yaml`, `loop-constraints.md`, `LOOP.md`, `ops/prompts/**`, `.github/**`, `scripts/check.mjs`, `harness/**`,
  `deploy/**`, `.env*`, `*.db`, `*.key`, `*.pem`
- `src/**`, `ops/**`, `mcp/**`, `README.md`, `ROADMAP.md`, `STATE.md`, `docs/kette.md`, `docs/**` außer `docs/kunden/` und
  `docs/richtung/`: unverändert
- `docs/kunden/**`, `docs/richtung/**`, `goals/kunden/[0-9]*`: nur die Maske `*.**` eines echten Treffers nach Entscheidung 5, je
  Treffer genau eine Zeile; kunden 19 unverändert
- `goals/*/verdicts/**`: unverändert, auch wenn dort ein Betrag steht (fehler 14 Entscheidung 3)
- bestehende Goal-Dateien und Vorschläge sonst: unverändert
- `test/**` außer `test/no-customer-revenue.test.ts`: unverändert; dort keine bestehende Erwartung gestrichen oder geändert, die
  Regeln `TOTAL_BEFORE`, `TOTAL_COUNT`, `ALLOWED_BEFORE` und `ALLOWED_AFTER` unverändert
- Force-Push, Löschen eines Branches, Umschreiben der Historie, Änderung der Sichtbarkeit des Repos
- kein fester Port, kein Port `3100`, `8081`, `8180`, `8190`, `3200`
- loop-constraints.md gilt zusätzlich

## Budget
- max Zyklen: 4
- max Versuche pro Gap: 3

## Progress Log
- 2026-11-29 Zyklus 1: Punkte 1, 2, 3 und 4 gebaut: `test/no-customer-revenue.test.ts` meldet über `SINGLE_PAYMENT_BEFORE` einen Betrag hinter „eine“, „einer“, „die einzige“ oder „der einzigen“, optional „fremde(n)“, mit „Zahlung“, „Aufladung“ oder „Überweisung“ und „über“, „von“ oder „in Höhe von“, außer direkt davor steht „ mit (dem) Bonus“ (`PRODUCT_TIER_AFTER`); der Eintrag „eine (fremde) Zahlung über“ ist aus `SINGLE_BEFORE` darin aufgegangen, sechs Zeilen in `goals/fehler/ANNAHMEN.md`. Rot gesehen mit einer Kopie des Tests, in der jede Erwartung `expect.soft` ist: mit den alten Regeln alle 7 neuen Treffer; ohne `PRODUCT_TIER_AFTER` die beiden Sätze mit Bonus und der Scan mit `goals/kunden/19-bringen-der-befehl-zum-update-und-die-stufe-1-usd-eine-zahlung.md:38`; mit „mit Bonus“ irgendwo im Rest „kam an, mit Bonus“; ohne Wortanfang die beiden Sätze mit „keine“; mit „jede“ als Artikel die drei Sätze mit „jede“; mit Mehrzahl und optionalem Artikel dazu die Sätze mit Mehrzahl; mit `*.**` als Betrag die maskierten Sätze. Mehrzahl allein bleibt grün, weil der Artikel sie fernhält. Echte Treffer nach dem Bau: keine, nichts maskiert, `goals/RISIKEN.md` unverändert; die Suche nach Formen aus Entscheidung 4 mit Betrag fand nur kunden 19 Zeile 40 (Stufe 1), kein Vorschlag. Die Prüfungen von fehler 14 und 16 ohne Netz geben vor und nach dem Bau dieselben Werte aus (nur 16 auf 18 Tests). Prüfbefehle: P1 vitest Exit 0 (18 von 18), nichts, nichts, 2; P2 vitest Exit 0 (1 von 18, 17 übersprungen), 0, 0, `stimmig`; P3 6, 0, 0; P4 `check` Exit 0 (3007 von 3007, 194 s).
- 2026-11-29 Zyklus 2: Abschluss gemeldet, Punkte 1, 2, 3 und 4, `dev` war schon im Branch (kein neuer Commit). Prüfbefehle am Kopf `4c168f3`: P1 vitest Exit 0 (18 von 18), nichts, nichts, 2; P2 vitest Exit 0 (1 von 18, 17 übersprungen), 0, 0, `stimmig`; P3 6, 0, 0; P4 `check` Exit 0 (3007 von 3007, 183 s); am PR Job `check` grün, Job `e2e` lief beim Abschluss noch und ist hier nicht nötig, weil der Diff nur `test/no-customer-revenue.test.ts` und `goals/` berührt.
- 2026-11-29 Zyklus 3: Punkt 5 gebaut: `unemphasized` in `test/no-customer-revenue.test.ts` entfernt vor dem Scan nur `**`, `__`, `*`, `_` oder Backticks direkt um einen Betrag (um die Zahl allein oder um Zahl und Einheit), zwei neue `it` mit 8 Treffern und 4 Sätzen ohne Treffer, eine Zeile in `goals/fehler/ANNAHMEN.md`. Rot gesehen mit einer Kopie des Tests, in der jede Erwartung `expect.soft` ist: ohne `unemphasized` 7 der 8 neuen Treffer (grün schon vorher `Kunde 4 gab` mit Backticks, weil ein Backtick `AMOUNT` nicht stört); mit dem Entfernen aller Backticks des Absatzes beide Sätze mit benanntem Test und der Scan über die echten Dateien. Echte Treffer nach dem Bau: keine, nichts maskiert. Punkt 3 ist wieder offen: Seit dem Kritik-Commit `27491a6` steht `goals/_vorschlaege/fehler-kritik-2026-11-29-1.md` im Diff, und die zweite Prüfung erlaubt nur `goals/_vorschlaege/fehler-[0-9-]+\.md`, Frage an den Tech Lead auf dem Topic. Die Prüfungen von fehler 14 und 16 ohne Netz geben dieselben Werte aus (nur 18 auf 20 Tests). Prüfbefehle: P1 vitest Exit 0 (20 von 20), nichts, nichts, 2; P2 vitest Exit 0, 0, 0, `stimmig`; P3 7, 1 (die Vorschlagsdatei), 0; P4 `check` Exit 0 (3009 von 3009, 202 s); P5 vitest Exit 0, nichts, 1, 1, vitest Exit 0.

## Blockers
- keine
