# Wache Goal 05: Kein Aufrufer öffnet die Kasse per Karte bei Sunset aus Versehen

## Status
PLANNED

## Active Objective
Seit wache 04 entscheidet `cardClosedFor` allein, ob die Kasse per Karte zu ist, aber vier Aufrufer können die Angaben dazu noch
weglassen, ohne dass es jemand merkt. `cardRedirect` nimmt `{ intakeClosed: false }` als Vorgabe (`src/payments/card-way.ts:144`),
`DigistoreDeps.intakeClosed` ist optional und fällt mit `?? false` auf „offen“ zurück (`src/payments/digistore.ts:80` und `:332`),
`DigistoreDeps.now` fällt auf `new Date()` zurück (`src/payments/digistore.ts:240` und `:305`), und die 402 fragt `cardUrlFor` mit
`new Date()` statt der Uhr `clock()` von `createApp` (`src/inference/proxy.ts:412`). Ein neuer Aufrufer, der die Angabe vergisst,
öffnet die Kasse bei Sunset still, und ein Test mit fester Uhr sieht in der 402 eine andere Zeit als auf Seiten, `/card/<paket>` und
in der IPN. Nach diesem Goal sind Sunset und Uhr an jeder dieser Stellen Pflicht ohne Vorgabe, ein Aufruf ohne sie übersetzt nicht,
und die 402 fragt mit `clock()`.
Leitzahl: Stellen in `src/`, die über die Kasse per Karte mit einer Vorgabe oder einer eigenen Uhr urteilen, Ziel 0 (heute 4).
Widerlegt, wenn ein Aufruf von `cardRedirect` ohne die Angabe am Kopf von `dev` schon nicht übersetzt und die 402 schon `clock()`
fragt.
MVP: Funktion, weil nach dem Sunset sonst ein neuer Aufrufer oder eine andere Uhr Credits per Karte verkauft, die hier nicht mehr
verkauft werden.

## Voraussetzungen
- wache Goal 04 DONE

## Kontext für den Maker
- Ziel in einem Satz: Wer nach dem Sunset auf eine Seite, `/card/<paket>`, die IPN oder eine 402 trifft, bekommt keinen Weg zur
  Karte, auch wenn später jemand einen neuen Aufrufer schreibt, weil der Compiler ihn ohne Sunset und Uhr ablehnt.
- Was danach schneller zu mehr zahlenden fremden Automatons führt: Ein Mensch, der nach dem Sunset per Karte zahlt und nichts
  bekommt, ist für jeden weiteren Automaton seines Betreibers verloren; ein Fehler, den `tsc` fängt, erreicht ihn nie.
- Quelle: `ROADMAP.md`, Topic `wache`, Glied 05 (Tech Lead 29.11.2026, PRO-33157 aus der Triage PRO-33145). Übernimmt
  `goals/_vorschlaege/wache-kritik-2026-11-28-1.md` und `goals/_vorschlaege/wache-kritik-2026-11-28-2.md`. Dieses Goal nennt
  `src/payments/card-way.ts`, `src/payments/digistore.ts`, `src/inference/proxy.ts` und in `src/app.ts` die beiden Aufrufe von
  `handleChat`, darf also nur sie im Laufzeitpfad ändern.
- **Zwei Abweichungen von der Zeile in `ROADMAP.md`, mit Beleg am Kopf 83a9bf0 von `dev`:**
  1. `tsc` in `check` übersetzt nur `src/` (`tsconfig.json`, `"include": ["src"]`), und vitest prüft keine Typen. Ein Aufruf unter
     `// @ts-expect-error` in einem Test beweist dort also nichts. Den Beweis führt deshalb ein Test mit der Compiler-API von
     `typescript` (wie `test/db-report-no-duplicate-keys.test.ts`), siehe Entscheidung 5.
  2. `DigistoreDeps.now` fällt an zwei Stellen auf `new Date()` zurück (`src/payments/digistore.ts:240` und `:305`); `:305` ist die
     Uhr, mit der die IPN `cardClosedFor` fragt. Das ist die vierte Stelle der Leitzahl und zieht mit, denn `createApp` setzt sie
     schon (`now: clock`, `src/app.ts:2656`) und `test/digistore-ipn.test.ts` übergibt sie überall schon.
- **Entscheidungen des Tech Lead (29.11.2026).** Der Maker schreibt jede davon mit Grund als Zeile `- <JJJJ-MM-TT>, wache 05: …` in
  `goals/wache/ANNAHMEN.md`.
  1. **`cardRedirect`:** Der Parameter heißt `opts: { intakeClosed: boolean }` ohne Vorgabe. `cardUrlFor` ruft `cardClosedFor`
     weiter ausdrücklich mit `{ intakeClosed: false }`, weil die 402 bei Sunset ihren eigenen Text hat (wache 04, Entscheidung 2);
     das ist eine Angabe, keine Vorgabe, und bleibt.
  2. **`DigistoreDeps`:** `intakeClosed: () => boolean` und `now: () => Date` sind Pflicht. `handleDigistoreIpn` fragt
     `deps.intakeClosed()` ohne `?.` und `?? false`, beide Stellen mit `deps.now` rufen `deps.now()` ohne Rückfall. `createApp`
     bleibt, wie es ist (`now: clock, intakeClosed: () => intakeClosed`); `Partial<DigistoreDeps>` in den Optionen von `createApp`
     bleibt, weil `digistoreDeps` beide Werte selbst setzt.
  3. **Die Uhr der 402:** `ChatOptions` in `src/inference/proxy.ts` bekommt `now: () => Date` als Pflicht, `handleChat` den Parameter
     `chatOpts: ChatOptions` ohne Vorgabe `= {}`, und die 402 fragt `cardUrlFor(db, address, chatOpts.now())`. Beide Aufrufe in
     `src/app.ts` (der Weg `/v1/chat/completions` und der Hausauftrag) übergeben `now: clock`. Sonst ändert sich in `src/app.ts`
     nichts. `grantForHouseJob(db, address, new Date(), …)` (`src/inference/proxy.ts:354`) urteilt nicht über die Karte und bleibt.
  4. **Tests, die `handleChat`, `cardRedirect` oder `handleDigistoreIpn` direkt rufen,** bekommen nur die fehlende Angabe: eine Uhr
     (`now: () => NOW` mit der Zeit, die der Test schon nutzt, sonst `now: () => new Date()`), `{ intakeClosed: false }` oder
     `intakeClosed: () => false`. Kein Fall fällt weg, keine Erwartung ändert sich. Die betroffenen Dateien stehen in der Prüfung
     von Punkt 4.
  5. **Der Beweis am Typ:** `test/card-way-required.test.ts` legt mit `mkdtemp` unter `os.tmpdir()` eine Datei an, die
     `cardRedirect` ohne `opts`, `handleChat` mit `{}` statt Optionen mit `now`, ein `DigistoreDeps` ohne `intakeClosed` und ein
     zweites ohne `now` aus den Quellen unter `src/` importiert (absolute Pfade, Optionen aus `tsconfig.json` über `ts.parseJsonConfigFileContent`, `noEmit`), und
     übersetzt sie mit `ts.createProgram`. Fall „refuses at compile time every card call without the sunset or the clock“: jede der
     vier Stellen steht unter `// @ts-expect-error`, und `ts.getPreEmitDiagnostics` meldet nichts. Gegenprobe „counts one compile
     error for each card call without the sunset or the clock“: dieselbe Datei ohne die Zeilen `// @ts-expect-error` meldet genau 4
     Fehler, je Stelle einen. Am Kopf von `dev` ist der erste Fall rot (`TS2578: Unused '@ts-expect-error' directive`). Der Test
     räumt sein Verzeichnis auf und hat einen eigenen Timeout von 60 s.
  6. **Der Fall mit fester Uhr** in `test/card-way-pages.test.ts`, über `createApp` mit `now: () => <feste Zeit>`, nicht über einen
     direkten Aufruf von `handleChat`: Eine Wallet hat eine Erstattung, die auf der Uhr der App 1 Tag alt ist und auf der Wanduhr
     mehr als 60 Tage (feste Zeit etwa `2026-01-15T12:00:00Z`), ihr Guthaben reicht nicht, und die 402 von
     `/v1/chat/completions` nennt weder `card_url` noch `/card/`. Der Name heißt „names no card link in the 402 while the refund
     window is still open on the app clock“; der Name aus `ROADMAP.md` („… has passed on the app clock“) beschreibt den Fall, in dem
     der Link erscheinen muss, und war mit `new Date()` nicht rot. Am Kopf von `dev` ist der Fall rot, weil die 402 dort die Wanduhr
     fragt; die Zeile im Progress Log sagt, womit.
- **Byte für Byte.** Seiten, `/card/<paket>`, IPN und 402 antworten bei offener Kasse, bei Notschalter an und bei Sunset wie am Kopf
  von `dev`. Der Maker misst wie in wache 04 je Zustand einen sha256 der Antworten von `/`, `/errors/verify-500-database-error`,
  `/llms.txt`, `/pricing` und `/card/5?address=<Test-Adresse>` (Körper und `Location`, `createApp` mit Datenbank im Speicher) gegen
  einen Worktree von `origin/dev` und schreibt die Werte ins Progress Log.
- **Was mitzieht.** Vor dem Bau die Prüfbefehle ohne Netz der Goals mit Status `DONE`, die `card-way`, `digistore`, `proxy` oder
  `handleChat` nennen (`grep -l -E 'card-way|digistore|proxy\.ts|handleChat' goals/*/[0-9]*.md`), einmal am Kopf von `dev` fahren
  und nach dem Bau erneut. Wird ein fremder Prüfbefehl rot, ohne dass sein Zweck verletzt ist, fragt der Maker den Tech Lead auf dem
  Topic mit Befehl und beiden Ausgaben; der entscheidet mit einer Zeile `Abgelöst:` im `ANNAHMEN.md` des alten Goals.
- **Rollout** mit dem nächsten fälligen Deploy (`src/**`, Push auf `dev`). Live-Prüfung nach dem Release (Release Manager, nicht Teil
  dieses Goals): `/`, `/llms.txt`, `/pricing` und `/card/5` bleiben gleich wie vor dem Rollout.
- Zugang und Werkzeuge: Node 22 vorn im `PATH` (`PATH=/usr/bin:$PATH`), `check` und vitest im Vordergrund mit eigenem Timeout. Kein
  Kauf, kein Aufruf von Digistore24, kein POST an `/pay/digistore` der Produktion, kein Wert in `/opt/control-plane/.env`. Code,
  Bezeichner, Testnamen und Log-Zeilen englisch.

## Done Condition
- [ ] Ein Aufruf von `cardRedirect`, `handleChat` oder `handleDigistoreIpn` ohne Sunset oder Uhr übersetzt nicht, belegt mit dem
      Compiler und einer Gegenprobe.
      MVP: Funktion, weil ein neuer Aufrufer sonst die Kasse per Karte bei Sunset still öffnet.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/card-way-required.test.ts` muss Exit-Code 0 haben.
      Prüfung: `for t in "refuses at compile time every card call without the sunset or the clock" "counts one compile error for each card call without the sunset or the clock"; do grep -qF "\"$t\"" test/card-way-required.test.ts || echo "fehlt: $t"; done` muss nichts ausgeben.
      Prüfung: `grep -c 'intakeClosed: boolean } =' src/payments/card-way.ts` muss 0 ausgeben.
      Prüfung: `cat src/payments/digistore.ts | grep -c -E 'intakeClosed\?:|now\?:|deps\.intakeClosed\?\.|deps\.now \?\?'` muss 0 ausgeben.
      Prüfung: `grep -c 'chatOpts: ChatOptions = {}' src/inference/proxy.ts` muss 0 ausgeben.
      Prüfung: `awk '/^export interface ChatOptions/{p=1} p&&/^}/{p=0} p' src/inference/proxy.ts | grep -c -E '^ +now: \(\) => Date;'` muss genau 1 ausgeben.
- [ ] Die 402 fragt die Kasse per Karte mit der Uhr von `createApp`.
      MVP: Funktion, weil die 402 sonst mit einer anderen Zeit als Seiten, `/card/<paket>` und IPN über die Karte urteilt.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/card-way-pages.test.ts test/card-way.test.ts test/digistore-ipn.test.ts` muss Exit-Code 0 haben.
      Prüfung: `grep -c '"names no card link in the 402 while the refund window is still open on the app clock"' test/card-way-pages.test.ts` muss genau 1 ausgeben.
      Prüfung: `grep -c 'cardUrlFor(db, address, new Date())' src/inference/proxy.ts` muss 0 ausgeben.
      Prüfung: `grep -c 'cardUrlFor(db, address, chatOpts.now())' src/inference/proxy.ts` muss genau 1 ausgeben.
      Prüfung: `grep -c -E '\bnow: clock\b' src/app.ts` muss genau 3 ausgeben.
- [ ] Die Entscheidungen stehen in `goals/wache/ANNAHMEN.md`, der Diff bleibt in den Pfaden dieses Goals, und kein Testfall fällt weg.
      MVP: Funktion, weil das nächste Glied an der Kasse wissen muss, warum Sunset und Uhr Pflicht sind.
      Prüfung: `grep -cE '^- [0-9]{4}-[0-9]{2}-[0-9]{2}, wache 05: ' goals/wache/ANNAHMEN.md` muss mindestens 6 ausgeben.
      Prüfung: `git diff --name-only $(git merge-base origin/dev HEAD) HEAD | grep -vE '^(src/app\.ts|src/payments/card-way\.ts|src/payments/digistore\.ts|src/inference/proxy\.ts|test/(card-way|card-way-pages|card-way-required|card-checkout|digistore-ipn|openrouter|openrouter-pin-models|inference-shortened|inference-shortened-empty|inference-model-not-found|inference-maintained-update|provider-routing|werbung)\.test\.ts|goals/wache/.*|goals/[a-z]+/ANNAHMEN\.md)$' | wc -l` muss 0 ausgeben.
      Prüfung: `git diff --diff-filter=D --name-only $(git merge-base origin/dev HEAD) HEAD -- test | wc -l` muss 0 ausgeben.
      Prüfung: `b=$(git merge-base origin/dev HEAD); for f in $(git diff --name-only --diff-filter=M $b HEAD -- test); do for m in '\b(it|test)\(' 'expect\('; do [ "$(grep -cE "$m" "$f")" -ge "$(git show "$b:$f" | grep -cE "$m")" ] || echo "weniger: $f $m"; done; done` muss nichts ausgeben.
- [ ] Der Job `e2e` am Kopf des Goal-PR ist grün.
      MVP: Funktion, weil sich `src/payments/**`, `src/inference/proxy.ts` und `src/app.ts` im Laufzeitpfad ändern und der code-host
      kein Docker hat.
      Prüfung (Netz): `gh pr checks $(gh pr list -R matthiashippe/control-plane --head goal/wache-05 --state open --json number -q '.[0].number') -R matthiashippe/control-plane 2>&1 | grep -E '^e2e\s' | grep -c pass` muss genau 1 ausgeben.
- [ ] `check` ist grün.
      Prüfung: `PATH=/usr/bin:$PATH node scripts/check.mjs` muss Exit-Code 0 haben.
- [ ] goal-verifier PASS (K und B)

## Acceptance Criteria
- [ ] Ein neuer Aufrufer, der Sunset oder Uhr vergisst, scheitert in `check`, bevor er nach `dev` kommt.
- [ ] Offen, bei Notschalter an und bei Sunset antworten `/`, die Fehlerseiten, `/llms.txt`, `/pricing`, `/card/<paket>`, die IPN
      und die 402 Byte für Byte wie am Kopf von `dev`.
- [ ] Kein Gedankenstrich, keine Wallet-Adresse eines Kunden, kein Satz zu den Bedingungen des Einkaufs bei OpenRouter.

## Deny List
- `loop.yaml`, `gate.yaml`, `loop-constraints.md`, `LOOP.md`, `ops/prompts/**`, `.github/**`, `scripts/check.mjs`, `tsconfig.json`,
  `vitest.config.*`, `harness/**`, `deploy/**`, `.env*`, `*.db`, `*.key`, `*.pem`
- `src/payments/**` außer `card-way.ts` und `digistore.ts`, `src/inference/**` außer `proxy.ts`, `src/auth/**`, `src/konto/**`,
  `src/public/**`, `ops/**`, `mcp/**`, `README.md`: unverändert
- `src/app.ts`: nur `now: clock` an den beiden Aufrufen von `handleChat` (Entscheidung 3); jede Antwort bleibt Byte für Byte
- `src/payments/card-way.ts`, `src/payments/digistore.ts`, `src/inference/proxy.ts`: nur die Signaturen und Aufrufe aus den
  Entscheidungen 1 bis 3, keine neue Logik, kein neuer Grund in `cardClosedFor`
- `docs/soll/**`: unverändert, keine Fläche bekommt einen neuen Zustand
- `test/**` außer den Dateien aus der Prüfung von Punkt 3: unverändert; in den genannten Dateien nur die fehlende Angabe aus
  Entscheidung 4 und die neuen Fälle aus Entscheidung 5 und 6, kein bestehender Fall wird gelockert
- `ROADMAP.md`, `docs/kette.md`, bestehende Goal-Dateien und Vorschläge: nur lesen; in fremden `ANNAHMEN.md` nur Zeilen `Abgelöst:`,
  die der Tech Lead entschieden hat
- `package.json` und `pnpm-lock.yaml`: kein neues Paket (`typescript` ist schon da)
- ein Kauf, ein Aufruf von Digistore24, ein POST an `/pay/digistore` der Produktion, jeder Wert in `/opt/control-plane/.env`, ein
  Rollout oder Neustart durch einen Agent, Wallet-Bewegung, Gutschrift von Hand (`loop-constraints.md`, Grundregeln 9 und 10)
- kein fester Port, kein Port `3100`, `8081`, `8180`, `8190`, `3200`
- loop-constraints.md gilt zusätzlich

## Budget
- max Zyklen: 4
- max Versuche pro Gap: 3

## Progress Log

## Blockers
- keine
