# Kunden Goal 20: Der Richtungs-Check sieht auch den Weg über /pay/5/, und seine Tests hängen nicht an der vollen Stunde

## Status
PLANNED

## Active Objective
kunden 19 zählt in `TOPUPS 1 USD` jeden Kauf der Stufe 1, auch den auf `/pay/5/`, der mit der zweiten Zeile des Angebots nur die
kleinste Stufe signiert (`src/payments/pay.ts:505` bis `:513`). Den Versuch davor sieht niemand: `is_pay_one` in
`ops/usdc_bands.py:148` zählt nur Anfragen auf `/pay/1` und darunter, also bleibt eine fremde Runtime, die auf `/pay/5/` eine 402
bekommt und dort scheitert, in `ops/usdc-bands.sh` unsichtbar. Nach diesem Goal gibt `ops/usdc-bands.sh` direkt nach `PAY 1` die
Zeile `PAY 5 since <t> until <u>: <p> answers 402, <q> answers 200, <r> other` aus, und `PAY 1` bleibt Byte für Byte, weil kunden 18
und 19 sie prüfen. Dazu hängen die vier Fälle, die den Standardbericht von `ops/db-report.cjs` zweimal ohne `CP_UNTIL` vergleichen
(`test/conway-payers.test.ts`, `test/customer-decline.test.ts`, `test/sandbox-customer.test.ts`, `test/usdc-bands.test.ts`), nicht
mehr an der laufenden UTC-Stunde (`runtime_funnel.until`, `ops/db-report.cjs:1264`): `check` war an PR #510 um 15:00:03 UTC einmal
ohne Ursache rot. Und `docs/loop-fallen.md` nennt die Falle, dass `grep` in der Shell von Claude Code auf dem code-host ugrep ist.
Leitzahl: fremde Antworten 402 und 200 auf `/pay/5/` je Woche neben denen auf `/pay/1/`.
Widerlegt, wenn `ops/usdc-bands.sh --selftest` am Kopf von `dev` schon eine Zeile `PAY 5` prüft.
MVP: Funktion, weil der Richtungs-Check am 04.12. sonst nicht unterscheiden kann, ob niemand an die Kasse kommt oder jemand dort
scheitert, und ein roter `check` ohne Ursache das Merge-Gate anhält.

## Voraussetzungen
- kunden Goal 19 DONE

## Kontext für den Maker
- Ziel in einem Satz: Wer die Kette steuert, sieht mit einem Befehl, ob fremde Runtimes auf `/pay/5/` an die Kasse kommen und dort
  zahlen oder scheitern, und `check` wird nie mehr nur wegen der vollen Stunde rot.
- Was danach schneller zu mehr zahlenden fremden Automatons führt: Abschlusskriterium sind drei zahlende fremde Automatons in einer
  Woche (`ROADMAP.md`). Der Richtungs-Check spätestens am 04.12. entscheidet, ob der nächste Hebel beim Update der Runtime liegt oder
  beim Kauf; eine Null bei `PAY 1` und `TOPUPS 1 USD` sagt ohne `PAY 5` nicht, ob die Runtimes den anderen Weg nehmen. Ein roter
  `check` ohne Ursache kostet jedes Goal einen Neustart von Hand.
- Quelle: `ROADMAP.md`, Topic `kunden`, Glied 20 (Tech Lead 29.11.2026, PRO-33157 aus der Triage PRO-33145). Übernimmt
  `goals/_vorschlaege/kunden-kritik-2026-11-28-2.md` (`PAY 5`), `goals/_vorschlaege/kunden-kritik-2026-11-28-3.md` (ugrep) und
  `goals/_vorschlaege/umzug-kritik-2026-11-28-1.md` (volle Stunde). Vorgänger
  `goals/kunden/19-bringen-der-befehl-zum-update-und-die-stufe-1-usd-eine-zahlung.md` (DONE).
- **Entscheidungen des Tech Lead (29.11.2026).** Der Maker schreibt jede davon mit Grund als Zeile `- <JJJJ-MM-TT>, kunden 20: …` in
  `goals/kunden/ANNAHMEN.md`.
  1. **`PAY 5` zählt wie `PAY 1`, nur auf dem anderen Pfad:** jede Anfrage auf genau `/pay/5` oder unter `/pay/5/` (die Query zählt
     nicht zum Pfad), von einer IP, die nicht auf der eigenen Liste steht (`conway_own_list`, `CP_OWN_IPS`), mit `since <= ts < until`,
     nach Status 402, 200 und sonst. `/pay/500/` und `/pay/50` sind andere Stufen und zählen nie (500 steht in `TOPUP_TIERS_USD`).
     Welche Zeile des Angebots die Runtime signiert, zeigt das Zugriffslog nicht; das sagt `TOPUPS 1 USD`.
  2. **`PAY 1` und die übrigen Zeilen bleiben Byte für Byte**, `is_pay_one` und die Ausgabe von `PAY 1` in `ops/usdc_bands.py`
     unverändert. Die Ausgabe hat danach fünf Zeilen in dieser Reihenfolge: `USDC BANDS`, `TOPUPS 1 USD`, `PAY 1`, `PAY 5`,
     `TIER 1 SOLD`. Die Kopfzeile von `ops/usdc-bands.sh` nennt `PAY 5` an dieser Stelle. Die Erwartung „exactly four lines of output“
     im Selbsttest wird „exactly five lines of output“, `TIER 1 SOLD` wird dort ab Zeile 5 gelesen; keine andere Erwartung ändert
     sich. `docs/kunden/stufe-1-2026-11.md` und `docs/kunden/nach-dem-update-2026-11.md` bleiben unverändert: Ihre Prüfungen mit Netz
     vergleichen nur Zeilen `^(TOPUPS|PAY) 1 `, die `PAY 5` nicht trifft.
  3. **Der Selbsttest pflanzt für `PAY 5` dieselben Fälle wie für `PAY 1`**: fremde Zeilen auf `/pay/5/<adresse>` mit 402 (eine genau
     bei `--since`), mit 200, mit Query und mit einem anderen Status, eine eigene Zeile, eine auf `/pay/500/`, eine eine Sekunde vor
     `--since` und eine genau bei `--until`; die schon gepflanzte Zeile auf `/pay/5/` aus kunden 18 zählt mit. Die Gegenrichtung der
     eigenen Liste prüft er wie bei `PAY 1` (`CP_OWN_IPS` ohne die eigene IP zählt sie). Der Grund jedes neuen Falls beginnt mit
     `PAY 5 `. Rot vor dem Fix, die Zeile im Progress Log nennt, womit.
  4. **Die volle Stunde: festes `CP_UNTIL` je Paar, `ops/db-report.cjs` bleibt.** In den vier Fällen „leaves the default report
     unchanged …“ bekommen beide Läufe des Paars dasselbe `CP_UNTIL: "2026-11-20T00:00:00Z"` statt `{}`. Kein Wiederholen bei
     Stundenwechsel: Das feste Fenster macht den Vergleich unabhängig von der Uhr, und die Rundung auf die Stunde in
     `ops/db-report.cjs` ist für die Produktion richtig. Der zweite Vergleich in `test/conway-payers.test.ts` (mit `CP_REPORT=decline`)
     hat sein `CP_UNTIL` schon. Der Tech Lead hat am 29.11. gezeigt, dass eine Uhr 100 ms vor der vollen Stunde (Prüfung zu Punkt 3)
     am Kopf von `dev` alle vier Fälle rot macht und mit dem festen `CP_UNTIL` alle 46 Tests der vier Dateien grün sind; der Maker
     fährt das vor und nach dem Bau und nennt beides im Progress Log.
  5. **Kein Bau aus einer Messung, keine Messung in diesem Goal.** Die Leitzahl misst der Richtungs-Check mit
     `bash ops/usdc-bands.sh --since <t> --until <u>`; ein neues Dokument unter `docs/kunden/` entsteht hier nicht.
- **Absatz in `docs/loop-fallen.md`** unter `## check und vitest`, Deutsch: In der Shell von Claude Code auf dem code-host ist
  `grep` eine Funktion auf ugrep, die `$` mitten im Muster als Zeilenende liest; `grep -c "json_extract(meta, '\$.usd')"
  ops/db-report.cjs` gibt dort 0, `/usr/bin/grep` 2 (Tech Lead 29.11.2026, Progress Log von kunden 19, Zyklus 2). Prüfbefehle mit `$`,
  `\b` oder einem Oder im Grundmuster schreiben `/usr/bin/grep`, und wer einen Prüfbefehl in dieser Shell fährt, nimmt
  `/usr/bin/grep` oder `command grep`.
- **Was mitzieht.** Vor dem Bau die Prüfbefehle ohne Netz der Goals mit Status `DONE`, die einen berührten Pfad nennen
  (`/usr/bin/grep -l -E 'usdc-bands|usdc_bands|conway-payers\.test|customer-decline\.test|sandbox-customer\.test|loop-fallen' goals/*/[0-9]*.md`,
  am 29.11. sieben Dateien), einmal am Kopf von `dev` fahren und nach dem Bau erneut; ein fremder roter Prüfbefehl geht mit Befehl und
  beiden Ausgaben als Frage an den Tech Lead auf dem Topic.
- Node 22 vorn im `PATH` (`PATH=/usr/bin:$PATH`), `check` und vitest im Vordergrund mit eigenem Timeout. Kein Zugang zur Produktion
  nötig, kein Rollout (`ops/**`, `test/**`, `docs/**` sind nicht im Laufzeitpfad). Code, Bezeichner, Testnamen und Ausgaben englisch.

## Done Condition
- [ ] `ops/usdc-bands.sh` gibt direkt nach `PAY 1` die Zeile `PAY 5 since <t> until <u>: <p> answers 402, <q> answers 200, <r> other`
      aus, gezählt nach Entscheidung 1; Test und Selbsttest pflanzen die Fälle aus Entscheidung 3 in beiden Richtungen und waren vor
      dem Fix rot. Der Test heißt `prints PAY 5 right after PAY 1 with the foreign answers on /pay/5/ by status`.
      MVP: Funktion, weil der Richtungs-Check ohne diese Zeile nicht sieht, ob fremde Runtimes auf `/pay/5/` an die Kasse kommen.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/usdc-bands.test.ts` muss Exit-Code 0 haben.
      Prüfung: `PATH=/usr/bin:$PATH pnpm -s vitest run test/usdc-bands.test.ts -t "PAY 5"` muss Exit-Code 0 liefern und in der Ausgabe `1 passed` enthalten.
      Prüfung: `PATH=/usr/bin:$PATH bash ops/usdc-bands.sh --selftest | tail -1` muss mit `SELFTEST OK` beginnen.
      Prüfung: `PATH=/usr/bin:$PATH bash ops/usdc-bands.sh --selftest | /usr/bin/grep -c '^ok PAY 5 '` muss mindestens 2 ausgeben.
      Prüfung: `PATH=/usr/bin:$PATH bash ops/usdc-bands.sh --selftest | /usr/bin/grep -c '^ok exactly five lines of output$'` muss genau 1 ausgeben.
      Prüfung: `PATH=/usr/bin:$PATH bash ops/usdc-bands.sh --selftest | /usr/bin/grep -c '^FAIL'` muss 0 ausgeben.
      Prüfung: `/usr/bin/grep -cF '"PAY 5 since $S until $U: ' ops/usdc-bands.sh` muss mindestens 1 ausgeben.
      Prüfung: `/usr/bin/grep -cF '/pay/500/' ops/usdc-bands.sh` muss mindestens 1 ausgeben.
      Prüfung: `/usr/bin/grep -cE '^#   PAY 5 since <t> until <u>: <p> answers 402, <q> answers 200, <r> other$' ops/usdc-bands.sh` muss genau 1 ausgeben.
- [ ] `PAY 1` bleibt Byte für Byte: Regel, Ausgabe und die Erwartung des Selbsttests aus kunden 18 stehen unverändert.
      MVP: Funktion, weil kunden 18 und 19 ihre Messungen gegen genau diese Zeile prüfen.
      Prüfung: `/usr/bin/grep -cF 'return path == "/pay/1" or path.startswith("/pay/1/")' ops/usdc_bands.py` muss genau 1 ausgeben.
      Prüfung: `/usr/bin/grep -cF 'print(f"PAY 1 since {since_arg} until {until_arg}: {p402} answers 402, {p200} answers 200, {other} other")' ops/usdc_bands.py` muss genau 1 ausgeben.
      Prüfung: `/usr/bin/grep -cF '"PAY 1 since $S until $U: 2 answers 402, 1 answers 200, 1 other"' ops/usdc-bands.sh` muss genau 1 ausgeben.
      Prüfung: `git diff --name-only $(git merge-base origin/dev HEAD) HEAD -- ops/db-report.cjs docs/kunden | wc -l` muss 0 ausgeben.
- [ ] Die vier Fälle, die den Standardbericht zweimal vergleichen, geben beiden Läufen dasselbe feste `CP_UNTIL` (Entscheidung 4) und
      bleiben grün, auch wenn die zwei Läufe auf zwei Seiten einer vollen Stunde liegen; vor dem Fix waren sie mit derselben Uhr rot.
      MVP: Funktion, weil `check` sonst um jede volle Stunde ohne Ursache rot werden kann und das Merge-Gate anhält.
      Prüfung: `cat test/conway-payers.test.ts test/customer-decline.test.ts test/sandbox-customer.test.ts test/usdc-bands.test.ts | /usr/bin/grep -cE 'run\(("ops/db-report\.cjs"|without), p, \{\}\)'` muss 0 ausgeben.
      Prüfung: `cat test/conway-payers.test.ts test/customer-decline.test.ts test/sandbox-customer.test.ts test/usdc-bands.test.ts | /usr/bin/grep -cF 'CP_UNTIL: "2026-11-20T00:00:00Z"'` muss mindestens 8 ausgeben.
      Prüfung: `d=$(mktemp -d); printf '%s\n' 'if (process.argv[1] === "-" && process.env.CLOCK_FILE) { const fs = require("fs"); const n = Number(fs.readFileSync(process.env.CLOCK_FILE, "utf-8")) || 0; fs.writeFileSync(process.env.CLOCK_FILE, String(n + 1)); const R = Date, r0 = R.now(), f0 = Math.ceil(r0 / 3600e3) * 3600e3 - 100 + (n % 2) * 200, now = () => f0 + (R.now() - r0); globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; }' >"$d/clock.cjs"; for t in test/conway-payers.test.ts test/customer-decline.test.ts test/sandbox-customer.test.ts test/usdc-bands.test.ts; do : >"$d/n"; PATH=/usr/bin:$PATH CLOCK_FILE="$d/n" NODE_OPTIONS="--require $d/clock.cjs" pnpm -s vitest run "$t" >/dev/null 2>&1 && echo gruen || echo rot; done; rm -rf "$d"` muss genau vier Zeilen `gruen` und keine Zeile `rot` ausgeben.
- [ ] `docs/loop-fallen.md` nennt unter `## check und vitest` die Falle mit ugrep und den Weg mit `/usr/bin/grep`.
      MVP: Funktion, weil ein falsch gelesener Prüfbefehl eine Linse zu einem falschen Urteil bringt und einen Zyklus kostet.
      Prüfung: `awk '/^## /{s=$0} s=="## check und vitest" && /ugrep/ && /\/usr\/bin\/grep/{n++} END{print n+0}' docs/loop-fallen.md` muss mindestens 1 ausgeben.
      Prüfung: `/usr/bin/grep -c 'ugrep' docs/loop-fallen.md` muss mindestens 1 ausgeben.
- [ ] Die Entscheidungen stehen in `goals/kunden/ANNAHMEN.md`, der Diff bleibt in den Pfaden dieses Goals, kein Test fällt weg.
      MVP: Funktion, weil das nächste Glied wissen muss, was `PAY 5` zählt und warum das Fenster der Tests fest ist.
      Prüfung: `/usr/bin/grep -cE '^- [0-9]{4}-[0-9]{2}-[0-9]{2}, kunden 20: ' goals/kunden/ANNAHMEN.md` muss mindestens 5 ausgeben.
      Prüfung: `git diff --name-only $(git merge-base origin/dev HEAD) HEAD | /usr/bin/grep -vE '^(ops/usdc-bands\.sh|ops/usdc_bands\.py|test/usdc-bands\.test\.ts|test/conway-payers\.test\.ts|test/customer-decline\.test\.ts|test/sandbox-customer\.test\.ts|docs/loop-fallen\.md|goals/kunden/.*|goals/_vorschlaege/kunden-kritik-[0-9-]+\.md|goals/[a-z]+/ANNAHMEN\.md)$' | wc -l` muss 0 ausgeben.
      Prüfung: `git diff --diff-filter=D --name-only $(git merge-base origin/dev HEAD) HEAD -- test ops docs | wc -l` muss 0 ausgeben.
      Prüfung: `git diff $(git merge-base origin/dev HEAD) HEAD -- test | /usr/bin/grep -cE '^-\s*(it|describe)\('` muss 0 ausgeben.
- [ ] `check` ist grün.
      Prüfung: `PATH=/usr/bin:$PATH node scripts/check.mjs` muss Exit-Code 0 haben.
- [ ] goal-verifier PASS (K und B)

## Acceptance Criteria
- [ ] Kein Aufruf in der Produktion: Das Goal liest weder Datenbank noch Zugriffslog noch RPC, es prüft nur gepflanzte Dateien und
      den gepflanzten RPC des Selbsttests.
- [ ] Die Ausgabe von `ops/usdc-bands.sh` und der Selbsttest nennen nie eine Adresse, eine IP oder einen Hash.
- [ ] Kein Gedankenstrich in Doku, Annahmen und Progress Log.

## Deny List
- `loop.yaml`, `gate.yaml`, `loop-constraints.md`, `LOOP.md`, `ops/prompts/**`, `.github/**`, `scripts/check.mjs`, `harness/**`,
  `deploy/**`, `.env*`, `*.db`, `*.key`, `*.pem`
- `src/**`: unverändert
- `ops/db-report.cjs`: unverändert
- `ops/usdc_bands.py`: nur die neue Zählung und Ausgabe von `PAY 5`, `is_pay_one` und die Zeile `PAY 1` Byte für Byte;
  `ops/usdc-bands.sh`: nur Kopfzeile, gepflanzte Zeilen, neue Selbsttestfälle und die Erwartung der Zeilenzahl und der Zeile von
  `TIER 1 SOLD`; `ops/**` sonst: unverändert
- `test/conway-payers.test.ts`, `test/customer-decline.test.ts`, `test/sandbox-customer.test.ts`: nur das `CP_UNTIL` der beiden
  Läufe im Fall „leaves the default report unchanged …“; `test/usdc-bands.test.ts`: dasselbe, dazu der neue Test und ein Zugriffslog
  im Helfer `count`; `test/**` sonst: unverändert; nirgends eine Erwartung gestrichen
- `docs/loop-fallen.md`: nur der neue Absatz; `docs/kunden/**`, `ROADMAP.md`, `docs/kette.md`, `docs/richtung/**`, bestehende
  Goal-Dateien und Vorschläge: nur lesen
- jede Wallet-Bewegung, jeder Kauf und jede Aufladung (auch kein Aufruf von `/pay/` zum Testen), jedes Lesen oder Schreiben in der
  Produktion, ein Rollout oder Neustart durch einen Agent, jeder Kontakt zum Betreiber eines Automatons (`third_party_mail`), im Fork
  `matthiashippe/automaton` keine Änderung
- kein fester Port, kein Port `3100`, `8081`, `8180`, `8190`, `3200`
- loop-constraints.md gilt zusätzlich

## Budget
- max Zyklen: 4
- max Versuche pro Gap: 3

## Progress Log

## Blockers
- keine
