Schwere: 1
Goal: kunden 19
Befund: `test/usdc-bands.test.ts` trägt den Helfer `only` (eine Wallet und genau eine Zeile `topup` pflanzen, dann `topups_1usd` lesen) dreimal Zeichen für Zeichen gleich, je einmal in den drei neuen Fällen von kunden 19.
Beleg: `git grep -n -c 'const only = (meta: string | null, deltaMc: number) =>' -- test/usdc-bands.test.ts` -> `3`; `for s in 125 143 162; do sed -n "${s},$((s+10))p" test/usdc-bands.test.ts | md5sum; done` -> dreimal `307782a4d7c690d349d20b037648c496` | test/usdc-bands.test.ts:125
Empfehlung: `only` einmal auf Ebene der Datei neben `row` und `plant` definieren (etwa `onlyTopup(meta, deltaMc)`) und in den drei Fällen „counts a topup over /pay/1/ …“, „never counts another tier …“ und „counts a topup on /pay/5/ …“ aufrufen; die Erwartungen bleiben unverändert.
MVP: Schönheit

Linse Q, Frage 2. Die drei Kopien sind keine fachlich verschiedenen Aufbauten: gleiche Wallet `STRANGER`, gleicher Zeitpunkt `2026-11-07T00:00:00.000Z`, gleiche Ref `only`, gleiche Auswertung, nur die Erwartungen danach unterscheiden sich; ändert ein späteres Goal das Schema von `wallets` oder den Zeitpunkt des Fensters, müssen alle drei mitgehen. Kein Vorschlag und keine Annahme nennt den Helfer (`git grep -n -i 'const only\|usdc-bands.test' -- goals/_vorschlaege goals/*/ANNAHMEN.md` trifft nur `kunden-nacharbeit-2026-11-28-1` zu den 100000 mc und `goals/kunden/ANNAHMEN.md:90` zur Fixture-Datei).
