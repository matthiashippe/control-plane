# AGENTS.md

Conway-kompatibles Control Plane: Server, der die Teilmenge der Conway-API nachbaut, die die
unveränderte Automaton-Runtime aufruft, damit Nutzer nur `conwayApiUrl` umstellen. Protokoll in
`docs/protocol.md`. Seit dem 10.11.2026 läuft die Arbeit als Paperclip-Loop: zuerst `LOOP.md`, dann `loop-constraints.md`
(bindend), `ROADMAP.md`, `docs/kette.md`, `STATE.md` und die Goal-Datei unter `goals/<topic>/`. `GOAL.md` ist Geschichte.
Erprobte Wege und Fallen beim Prüfen, Messen und Testen auf dem code-host stehen in `docs/loop-fallen.md`.

## Befehle

- `pnpm install`, `pnpm build`, `pnpm typecheck`
- `pnpm test`: Unit (vitest), ohne Docker
- `pnpm e2e:smoke`: Harness hochfahren (Docker Compose), Provisionierung prüfen, runterfahren
- `pnpm e2e`: kompletter Erstlauf der Upstream-Runtime gegen das Control Plane
- `pnpm dev`: Control Plane lokal auf 127.0.0.1:8402 ohne TLS (nur für Unit-nahe Handarbeit)

Auf dem code-host, wo die Loop-Rollen arbeiten, gibt es kein Docker: `pnpm e2e`, `pnpm e2e:smoke` und jeder
Caddy-Container fallen dort aus, und `docker: command not found` kommt erst nach dem Aufsetzen. `pnpm e2e` läuft deshalb im
Job `e2e` auf GitHub-Rechnern (`check.yml`, `deploy.yml`). Lokal prüft man mit `pnpm dev` auf freiem Port (`CP_PORT`),
`CP_PROVIDER=mock`, einer Test-Adresse in `CP_PAY_TO` und `CP_DB_PATH` unter `/tmp`. Was erst Caddy liefert
(Sicherheits-Header, CSP-Hash, `request_body max_size`), fehlt dabei: `ops/smoke.sh <url> --no-proxy` überspringt genau diese
Prüfungen, und wer sie lokal braucht, setzt einen eigenen kleinen Proxy davor, der die Werte aus `deploy/Caddyfile` liest (am
19.09.2026 reichte ein Node-Wegwerf-Skript).

## Konventionen

- Node 22, TypeScript ESM, Hono + `@hono/node-server`, better-sqlite3, viem, siwe. Keine weiteren
  Frameworks ohne Grund in GOAL.md.
- Geld-Beträge als Integer-Cents (Credits) bzw. bigint atomare USDC (6 Dezimalen). Nie float.
- Jede Gutschrift und Abbuchung ist eine Ledger-Zeile in derselben SQLite-Transaktion wie der
  Saldo. Idempotenz über den Schlüssel, den der Client liefert (x402-Nonce, Idempotency-Key).
- Harness (`harness/`) ist die einzige Stelle, die selbst on-chain settlet. Produktionscode nutzt
  ausschließlich einen externen Facilitator.
- Deutsch in Doku und Commit-Messages, Code-Bezeichner Englisch.
- Unmittelbar vor jeder Handlung nach außen (ein freigegebener Kommentar über `ops/post-the-answers.py`, eine Testbestellung,
  die Wiederholung einer Vorführung) liest die Rolle den Issue-Thread per API neu, nicht nur den Weckruf vom Laufbeginn. Am 29.
  und 30.09.2026 kam ein STOPP mitten im Lauf, und beide Male lief die Außenwirkung trotzdem.
- Texte mit Backticks (Commit, PR, Kommentar) nur über ein gequotetes Heredoc (`<<'EOF'`) oder eine Datei übergeben: In einem
  ungequoteten Heredoc führt die Shell einen Befehl in Backticks wie `ops/deploy.sh` aus.

## Kit zuerst

Seit 01.12.2026, gilt in allen Repos: Jedes Design und jede Fläche setzt sich aus dem Kit dieses Projekts zusammen, im besten Fall zu 90 %. Vor jedem Design laufen drei Schritte:

1. Gibt es im Kit schon etwas Ähnliches? Dann wird es genommen.
2. Wenn nicht: Lohnt sich ein neuer Baustein, oder kommt das Design mit den vorhandenen Bausteinen aus? Beides ist gleich gültig. Das Kit wächst, wo ein Baustein mehrfach trägt, und bleibt überschaubar, damit sich Bauende und Nutzer überall zurechtfinden.
3. Ein neuer Baustein kommt zuerst ins Kit, dann auf die Fläche. Eigenes Layout direkt auf einer Fläche gibt es nicht.

Das SOLL, das Ticket oder der PR nennt je Element außerhalb des Kits die Wahl in einer Zeile (Kit genommen, Kit erweitert mit Grund, Design an den Bestand angepasst). Matthias: „Beide Optionen sind absolut valide. […] Genau diese Schritte müssen bei jedem Design erfolgen.“

## UX-Maximen

Jede Fläche folgt neun Maximen (Standing Rule von Matthias, 03.12.2026, gilt in allen Repos); ein Verstoß ist in Review und Abnahme ein Befund.

1. Erfolg bestätigt ein Häkchen mit kurzem Puls; der Knopf springt nach dem Speichern nicht hart auf „Gespeichert“.
2. Details öffnen sich, indem dasselbe Element aufgeht (Shared Layout), statt dass ein unverbundener neuer Block erscheint.
3. Icons wechseln nie hart, sondern blenden mit Scale und Blur ineinander über.
4. Listen stoppen am Ende nicht hart, sondern ziehen leicht über die Grenze und federn zurück; das Plattformverhalten wird nie abgeschaltet (`bounces={false}`, `overScrollMode="never"`, `overscroll-behavior: none`), außer wo Ziehen eine eigene Geste ist.
5. Bilder und Inhalte erscheinen über eine Maske, nicht nur mit einem einfachen Fade.
6. Ist ein Dialog oder Sheet offen, tritt der Hintergrund zurück (abdunkeln, weichzeichnen), damit nichts um Aufmerksamkeit konkurriert.
7. Fitts's Law: Große, nahe Ziele trifft man schneller. Ein Hinweis schließt mit einem großen Knopf „Verstanden“ im Blickfeld, nicht mit einem kleinen X in der Ecke; Touchziele mindestens 44 pt.
8. Hick's Law: Weniger Auswahl führt zu schnelleren Entscheidungen. Ein Menü zeigt nur, was jetzt zählt, im Beispiel drei Einträge (Teilen, Exportieren, Löschen) statt acht.
9. Doherty Threshold: Jede Eingabe zeigt in unter 400 ms eine Reaktion. Ein Like zählt sofort hoch, statt auf den Server zu warten; scheitert der Server, springt der Zustand zurück und ein Hinweis sagt es.

Bewegung folgt der Systemeinstellung „Bewegung reduzieren“ (`prefers-reduced-motion`, in React Native `useReducedMotion`) und fällt dann auf eine schlichte Überblendung zurück, die Information bleibt. Sie kommt aus dem Kit (Knopf mit Erfolgszustand, Sheet mit abgedunkeltem Hintergrund), nach „Kit zuerst“. Ein SOLL zeigt die Zustände, zwischen denen sich etwas bewegt (Knopf vor und nach dem Speichern, Karte zu und offen). Bestand wird nicht auf Zuruf umgebaut; wer eine Fläche ohnehin anfasst, zieht sie nach. Matthias: „bitte als standing rules maximine in allen brains und produkten notieren“.
