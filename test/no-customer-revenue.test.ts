/**
 * No amount a single customer paid or spent may land in the public repo (loop-constraints.md, rule 8).
 *
 * On 2026-11-26 two reports named how often, how much and at what time the one sandbox customer topped
 * up. Time and amount together lead to the public USDC transfer on Base and from there to the wallet.
 * The check that should have caught it only looked for amounts with two decimals, so a whole amount passed.
 *
 * This test reads every file that carries reports about customers and fails on each paragraph that
 * names a single customer and also carries an amount that is not masked as `*.**`. A paragraph (lines
 * up to the next blank line) is one unit, so a line break between "Kunde 1" and the amount does not
 * hide it. Totals over three or more customers and fixed amounts of the product stay allowed, but only
 * through the context directly around the amount; there is no exception for a file or a line. One single
 * payment ("eine Zahlung über", "einer Aufladung von", "der einzigen Überweisung in Höhe von") and a total
 * without a count of three or more payers count even when the paragraph names no customer.
 * Markdown emphasis right around an amount (bold, italics, backticks) does not hide it.
 * The failure names file and line, never the amount.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

/** Text that points at one single customer. */
const CUSTOMER_PATTERNS: readonly RegExp[] = [
  /\bKunden? [0-9]+\b(?![.,][0-9])/,
  /\b(?:CUSTOMER|DAY|LEDGER|SANDBOX|AFTER|PATH|LAST|QUIET) [0-9]+\b/,
  /Sandbox-Kunde/,
  /\b[Ee]in(?:e[mnr])? (?:einzelne[mnr]? )?fremde[mnr]? Automaton\b/,
  /von einer Adresse/,
  /\bseine[mnrs]? Wallet/,
  /\bihre[mnrs]? Wallet/,
  /\bseine[mnrs]? Aufladung/,
  /\bihre[mnrs]? Aufladung/,
  /\blud\b.*\bauf\b/,
  /\bgezahlt\b/,
  /\bzahlte\b/,
  /\bverbrauchte\b/,
];

/** An amount: whole or with decimals, in USD or USDC. `*.** USD` does not match. */
const AMOUNT = /(?<![\w.,*])[0-9]+(?:[.,][0-9]+)? ?(?:USD|USDC)\b/g;

/**
 * Markdown emphasis right around an amount (`**…**`, `__…__`, `*…*`, `_…_` or backticks), around the number
 * alone or around number and unit. `unemphasized` drops exactly these markers, so the amount counts as if it
 * were plain text; backticks elsewhere in the paragraph (as around a named test) stay untouched.
 */
const EMPHASIS_AROUND_AMOUNT = /(\*\*|__|`|\*|_)([0-9]+(?:[.,][0-9]+)?)(?:\1( ?(?:USD|USDC)\b)|( ?(?:USD|USDC))\1)/g;
const unemphasized = (text: string) =>
  text.replace(EMPHASIS_AROUND_AMOUNT, (_m, _marker, number: string, afterNumber?: string, afterUnit?: string) =>
    number + (afterNumber ?? afterUnit ?? ""),
  );

/**
 * A paragraph that names an address from the documentation ranges of RFC 5737 describes a fixture, and
 * amounts in fixtures are made up.
 */
const FIXTURE_ADDRESS = /\b(?:192\.0\.2|198\.51\.100|203\.0\.113)\.[0-9]{1,3}\b/;

/** Start of a word, aware of umlauts (`\b` in a JavaScript RegExp is not). */
const W = "(?<![\\p{L}\\p{N}_])";
/** Small words that may stand between a context and its amount. */
const LINK = "(?: (?:von|ist|zu|mit|heute|den|dem|der|die|des))?(?: (?:etwa|rund))?:?";
const before = (context: string) => new RegExp(`${W}(?:${context})${LINK} $`, "iu");

/**
 * Contexts that make the amount directly after them a fixed amount of the product or a total over all
 * customers. Each one is matched against the text right before the amount and has to end there.
 */
const ALLOWED_BEFORE: readonly RegExp[] = [
  before("unter|über|ab|bis|höchstens|mindestens"),
  before("Paket\\p{L}*"),
  before("Preis\\p{L}*"),
  before("Stufe\\p{L}*(?: (?:der|des) [\\p{L}-]+)?"),
  before("Tier\\p{L}*"),
  before("Startgutschrift\\p{L}*"),
  before("Schrittguthaben\\p{L}*"),
  before("Marge"),
  // inside the parentheses right after a named test: the made-up amounts of its fixture
  /\.test\.ts` \([^()]*$/,
];

/**
 * Context right after the amount: a total over three or more addresses or payers. A total over two is
 * not allowed, because each of the two knows the amount of the other from its own.
 */
const ALLOWED_AFTER: readonly RegExp[] = [/^ \((?:[3-9]|[1-9][0-9]+) (?:Adressen|Zahler)\b/];

/**
 * A total over all customers: "Summe aller …: " or "Summe über alle …: " right before the amount. It is a
 * total only when a count of three or more follows before the next full stop, semicolon or table bar, as
 * "(<n> Adressen)", "(<n> Zahler)" or "von <n> (…) Adressen|Zahlern|Wallets|Kunden". Without that count
 * the total may stand for one or two customers, so it always counts, with or without a customer pattern.
 */
const TOTAL_BEFORE = /(?<![\p{L}\p{N}_])Summe (?:aller|über alle) [^.;:]*: $/iu;
const TOTAL_SCOPE = /^[^.;|]*/;
const THREE_OR_MORE = "(?:[3-9]|[1-9][0-9]+)";
const TOTAL_COUNT = new RegExp(
  `\\(${THREE_OR_MORE} (?:Adressen|Zahler)\\b|(?<![\\p{L}\\p{N}_])von ${THREE_OR_MORE}(?: [\\p{L}-]+){0,3}? (?:Adressen|Zahlern|Wallets|Kunden)(?![\\p{L}\\p{N}_])`,
  "u",
);

/**
 * Context that makes an amount the amount of exactly one payment, payer or address, or a total over exactly
 * two payers or addresses. Such an amount belongs to one customer even when the paragraph names no customer
 * and even behind `über`, so it always counts.
 */
const SINGLE_BEFORE: readonly RegExp[] = [/(?<![\p{N}.,])1 über $/u];

/**
 * One single payment in any of its forms, right before the amount: "eine", "einer", "die einzige" or "der
 * einzigen", optionally "fremde" or "fremden", then "Zahlung", "Aufladung" or "Überweisung", then "über", "von"
 * or "in Höhe von". The start of a word keeps "keine" out, and "jede" or a plural stay thresholds.
 */
const SINGLE_PAYMENT_BEFORE =
  /(?<![\p{L}\p{N}_])(?:eine|einer|die einzige|der einzigen)(?: fremden?)? (?:Zahlung|Aufladung|Überweisung) (?:über|von|in Höhe von) $/iu;

/**
 * Right after the amount: " mit Bonus" or " mit dem Bonus". That is how goal files describe a tier of the
 * product (`/pay/<n>/`), not an amount a customer paid, so `SINGLE_PAYMENT_BEFORE` does not count it. Only
 * directly after the amount: "5 USD kam an, mit Bonus" still counts.
 */
const PRODUCT_TIER_AFTER = /^ mit (?:dem )?Bonus(?![\p{L}\p{N}_])/iu;
const SINGLE_AFTER: readonly RegExp[] = [/^ \(1 (?:Adresse|Zahler|Wallet)\b/, /^ \(2 (?:Adressen|Zahler|Wallets)\b/];

const SCANNED_DIRS: readonly { dir: string; recursive: boolean; name: RegExp }[] = [
  { dir: "docs/kunden", recursive: true, name: /\.md$/ },
  { dir: "docs/richtung", recursive: false, name: /\.md$/ },
  { dir: "goals/kunden", recursive: false, name: /^[0-9].*\.md$/ },
];
const SCANNED_FILES: readonly string[] = ["docs/kette.md", "ROADMAP.md", "STATE.md"];

type Unit = { line: number; text: string };

/** A list item or a table row starts a unit of its own, as in Markdown. */
const UNIT_START = /^\s*(?:[-*+]|[0-9]+\.)\s|^\s*\|/;
const FENCE = /^\s*```/;

/**
 * Joins the lines of each paragraph, list item or table row; `line` is its first line, counted from 1.
 * Wrapped lines stay together up to the next blank line, so a line break between the customer and the
 * amount does not hide the amount. Inside a fenced block every line is a record of its own (tool output),
 * so a total line of a tool does not count as part of the customer line above it.
 */
function paragraphs(content: string): Unit[] {
  const units: Unit[] = [];
  let start = 0;
  let lines: string[] = [];
  const flush = () => {
    if (lines.length) units.push({ line: start + 1, text: lines.join(" ") });
    lines = [];
  };
  let fenced = false;
  content.split("\n").forEach((raw, i) => {
    if (FENCE.test(raw)) {
      flush();
      fenced = !fenced;
      return;
    }
    if (raw.trim() === "") return flush();
    if (fenced || UNIT_START.test(raw)) flush();
    if (!lines.length) start = i;
    lines.push(raw.trim());
  });
  flush();
  return units;
}

function around(text: string, index: number, length: number): { head: string; tail: string } {
  return { head: text.slice(Math.max(0, index - 160), index), tail: text.slice(index + length, index + length + 40) };
}

/** Whether the amount is a total over all customers, and whether that total counts three or more. */
function total(text: string, index: number, length: number): { total: boolean; counted: boolean } {
  const { head } = around(text, index, length);
  if (!TOTAL_BEFORE.test(head)) return { total: false, counted: false };
  const scope = text.slice(index + length).match(TOTAL_SCOPE)?.[0] ?? "";
  return { total: true, counted: TOTAL_COUNT.test(scope) };
}

function allowedAmount(text: string, index: number, length: number): boolean {
  const { head, tail } = around(text, index, length);
  return (
    ALLOWED_BEFORE.some((re) => re.test(head)) ||
    ALLOWED_AFTER.some((re) => re.test(tail)) ||
    total(text, index, length).counted
  );
}

function singlePayerAmount(text: string, index: number, length: number): boolean {
  const { head, tail } = around(text, index, length);
  const sum = total(text, index, length);
  return (
    SINGLE_BEFORE.some((re) => re.test(head)) ||
    (SINGLE_PAYMENT_BEFORE.test(head) && !PRODUCT_TIER_AFTER.test(tail)) ||
    SINGLE_AFTER.some((re) => re.test(tail)) ||
    (sum.total && !sum.counted)
  );
}

/** Line numbers (first line of the paragraph) of every paragraph with an amount of a single customer. */
function customerAmountLines(content: string): number[] {
  const hits: number[] = [];
  for (const unit of paragraphs(content)) {
    const text = unemphasized(unit.text);
    if (FIXTURE_ADDRESS.test(text)) continue;
    const customer = CUSTOMER_PATTERNS.some((re) => re.test(text));
    const amounts = [...text.matchAll(AMOUNT)];
    const leaks = amounts.some(
      (m) =>
        singlePayerAmount(text, m.index, m[0].length) || (customer && !allowedAmount(text, m.index, m[0].length)),
    );
    if (leaks) hits.push(unit.line);
  }
  return hits;
}

function scannedFiles(): string[] {
  const files: string[] = [];
  for (const { dir, recursive, name } of SCANNED_DIRS) {
    const abs = join(ROOT, dir);
    if (!existsSync(abs)) continue;
    for (const entry of readdirSync(abs, { recursive, withFileTypes: true })) {
      if (!entry.isFile() || !name.test(entry.name)) continue;
      files.push(relative(ROOT, join(entry.parentPath, entry.name)));
    }
  }
  for (const file of SCANNED_FILES) if (existsSync(join(ROOT, file))) files.push(file);
  return files.sort();
}

describe("no revenue of a single customer in the public repo", () => {
  it("catches a whole amount of a single customer", () => {
    expect(customerAmountLines("Er hat dreimal 7 USD gezahlt und dann aufgehört.")).toEqual([1]);
    expect(customerAmountLines("Kunde 2 zahlte 20 USD.")).toEqual([1]);
  });

  it("catches an amount with decimals of a single customer", () => {
    expect(customerAmountLines("Kunde 9 gab 12,34 USD aus.")).toEqual([1]);
    expect(customerAmountLines("Kunde 9 gab 12.34 USDC aus.")).toEqual([1]);
    expect(customerAmountLines("Der Sandbox-Kunde hat noch 0,85 USD.")).toEqual([1]);
  });

  it("catches an amount of one single foreign automaton", () => {
    expect(customerAmountLines("Ein fremder Automaton brach 4 Anfragen ab, berechnet wurden 3,57 USD.")).toEqual([1]);
    expect(customerAmountLines("Einem einzelnen fremden Automaton haben wir 3,57 USD berechnet.")).toEqual([1]);
    expect(customerAmountLines("Ein fremder Automaton brach 4 Anfragen ab, berechnet wurden *.** USD.")).toEqual([]);
  });

  it("catches an amount that a line break separates from the customer", () => {
    const text = ["Intro.", "", "Kunde 3 kam am Montag wieder und", "gab dann 17 USD aus.", "", "Next."].join("\n");
    expect(customerAmountLines(text)).toEqual([3]);
  });

  it("catches a forbidden amount next to an allowed one in the same paragraph", () => {
    expect(customerAmountLines("Kunde 1 lag unter 5 USD und gab 13 USD aus.")).toEqual([1]);
  });

  it("lets totals over all customers through when they count three or more payers", () => {
    expect(customerAmountLines("Summe aller fremden Kunden: 56,78 USD in der Woche (4 Zahler).")).toEqual([]);
    expect(customerAmountLines("Kunde 1 war dabei. Summe aller fremden Kunden: 56,78 USD in der Woche (4 Zahler).")).toEqual([]);
    expect(customerAmountLines("Summe aller Conway-Zahler: 432 USDC in 30 Tagen von 17 aufladenden Wallets")).toEqual([]);
    expect(customerAmountLines("| Woche | Summe über alle Adressen: 56,78 USD (3 Adressen) |")).toEqual([]);
  });

  it("catches a total over all customers without a count of three or more", () => {
    expect(customerAmountLines("Summe aller fremden Kunden: 56,78 USD in der Woche.")).toEqual([1]);
    expect(customerAmountLines("Kunde 1 war dabei. Summe aller fremden Kunden: 56,78 USD in der Woche.")).toEqual([1]);
    expect(customerAmountLines("Summe aller fremden Kunden: 56,78 USD in der Woche von 2 Wallets.")).toEqual([1]);
    expect(customerAmountLines("Summe aller fremden Kunden: 56,78 USD in der Woche. Im Monat kamen Zahlungen von 4 Wallets.")).toEqual([1]);
    expect(customerAmountLines("| Summe über alle Adressen: 56,78 USD | 65,43 USD (4 Zahler) |")).toEqual([1]);
    expect(customerAmountLines("Summe aller fremden Kunden: *.** USD in der Woche.")).toEqual([]);
  });

  it("catches an amount of exactly one payment behind eine Zahlung über", () => {
    expect(customerAmountLines("Bei uns kam eine fremde Zahlung über 3,21 USD an.")).toEqual([1]);
    expect(customerAmountLines("Es gab eine Zahlung über 8 USD.")).toEqual([1]);
    expect(customerAmountLines("Eine fremde Zahlung über 3,21 USD kam an, Kunde 1 war es nicht.")).toEqual([1]);
    expect(customerAmountLines("Eine Zahlung über *.** USD")).toEqual([]);
  });

  it("lets thresholds on payments through", () => {
    expect(customerAmountLines("Bonus auf jede Zahlung über 5 USD")).toEqual([]);
    expect(customerAmountLines("Kunde 1 bekommt den Bonus auf jede Zahlung über 5 USD.")).toEqual([]);
    expect(customerAmountLines("Kunde 1 sah keine Zahlungen über 5 USD.")).toEqual([]);
    expect(customerAmountLines("Keine Zahlung über 5 USD kam an.")).toEqual([]);
  });

  it("catches an amount of exactly one payment in other forms", () => {
    expect(customerAmountLines("Bei uns kam nach einer fremden Zahlung über 3,21 USD nichts mehr.")).toEqual([1]);
    expect(customerAmountLines("Es kam eine fremde Zahlung von 3,21 USD an.")).toEqual([1]);
    expect(customerAmountLines("Es kam eine Aufladung über 3,21 USD an.")).toEqual([1]);
    expect(customerAmountLines("Das war die einzige Zahlung über 3,21 USD.")).toEqual([1]);
    expect(customerAmountLines("Wir sahen in der Woche nach der einzigen Überweisung in Höhe von 3,21 USD nichts mehr.")).toEqual([1]);
    expect(customerAmountLines("Es kam eine Überweisung in Höhe von 3,21 USD an.")).toEqual([1]);
    expect(customerAmountLines("Eine Aufladung von 5 USD kam an, mit Bonus.")).toEqual([1]);
  });

  it("lets thresholds, negations and a product tier with bonus through", () => {
    expect(customerAmountLines("Bonus auf jede Aufladung über 5 USD")).toEqual([]);
    expect(customerAmountLines("Es kam keine Überweisung von 5 USD.")).toEqual([]);
    expect(customerAmountLines("Eine Aufladung von 5 USD mit Bonus zählt nie.")).toEqual([]);
    expect(customerAmountLines("Es kam eine Aufladung über *.** USD an.")).toEqual([]);
    expect(customerAmountLines("Wir zählten Aufladungen über 5 USD und Überweisungen ab 5 USD.")).toEqual([]);
    expect(customerAmountLines("Die Stufe ist eine Aufladung von 5 USD mit dem Bonus.")).toEqual([]);
  });

  it("catches an amount of exactly one payment, payer or address without a customer pattern", () => {
    expect(customerAmountLines("| Fremde Zahlungen | 1 über 4,56 USD (1 Zahler) |")).toEqual([1]);
    expect(customerAmountLines("| Fremde Zahlungen | 1 über 4,56 USD |")).toEqual([1]);
    expect(customerAmountLines("| Fremde Inferenz-Ausgabe | 0,97 USD (1 Adresse) |")).toEqual([1]);
    expect(customerAmountLines("| Fremde Zahlungen | 6 über 43,21 USD (3 Zahler) | 11 über 4,56 USD |")).toEqual([]);
    expect(customerAmountLines("| Fremde Zahlungen | 1 über *.** USD (1 Zahler) |")).toEqual([]);
  });

  it("lets fixed amounts of the product through", () => {
    expect(customerAmountLines("Kunde 1 bekam ein Schrittguthaben von 10 Cent.")).toEqual([]);
    expect(customerAmountLines("Kunde 1 bekam ein Schrittguthaben von 2,19 USD.")).toEqual([]);
    expect(customerAmountLines("Seine Wallet liegt unter 5 USD, die kleinste Stufe ist 5 USD.")).toEqual([]);
    expect(customerAmountLines("Kunde 1 kaufte das Paket zu 20 USD nicht, der Preis von 2 USD blieb.")).toEqual([]);
  });

  it("lets totals over three or more addresses through, not over one or two", () => {
    expect(customerAmountLines("| Sandbox-Kunde | 43,21 USD (3 Adressen) | 65,43 USD (4 Zahler) |")).toEqual([]);
    expect(customerAmountLines("| Fremde Aufladungen | 6 über 65,43 USD (2 Zahler) |")).toEqual([1]);
    expect(customerAmountLines("| Fremde Inferenz-Ausgabe | 9,64 USD (2 Adressen) |")).toEqual([1]);
    expect(customerAmountLines("| Sandbox-Kunde | 87,65 USD (1 Zahler) |")).toEqual([1]);
  });

  it("reads every line of a fenced block as a record of its own", () => {
    const block = ["```", "CUSTOMER 1: first 2026-11-10, balance *.** USD", "WEEK: 8.76 USD foreign inference", "```"];
    expect(customerAmountLines(block.join("\n"))).toEqual([]);
    const leak = ["```", "WEEK: 8.76 USD foreign inference", "DAY 1 2026-11-12: 3 calls, 4.32 USD", "```"];
    expect(customerAmountLines(leak.join("\n"))).toEqual([3]);
  });

  it("lets made-up amounts of fixtures and named tests through", () => {
    expect(customerAmountLines("Fixture: Kunde 1 ruft von `198.51.100.7` und hat 5.43 USD ausgegeben.")).toEqual([]);
    expect(customerAmountLines("Kunde 1 ohne Geld; neuer Test `test/x.test.ts` (sechs Läufe von 3,21 USD auf 0).")).toEqual([]);
    expect(customerAmountLines("Kunde 1 ohne Geld; Test `test/x.test.ts`, dann gab Kunde 1 3,21 USD aus.")).toEqual([1]);
  });

  it("catches an amount in Markdown emphasis right around it", () => {
    expect(customerAmountLines("Kunde 2 zahlte **20 USD**.")).toEqual([1]);
    expect(customerAmountLines("Kunde 4 gab __7 USD__ aus.")).toEqual([1]);
    expect(customerAmountLines("Kunde 4 gab `7 USD` aus.")).toEqual([1]);
    expect(customerAmountLines("Kunde 2 zahlte **20** USD.")).toEqual([1]);
    expect(customerAmountLines("Kunde 9 gab *12,34 USD* aus.")).toEqual([1]);
    expect(customerAmountLines("Es kam eine Aufladung über **3,21 USD** an.")).toEqual([1]);
    expect(customerAmountLines("Es kam eine Aufladung über `3,21 USD` an.")).toEqual([1]);
    expect(customerAmountLines("| Fremde Zahlungen | 1 über **4,56 USD** |")).toEqual([1]);
  });

  it("keeps thresholds, named tests and masks in Markdown emphasis without a hit", () => {
    expect(customerAmountLines("Bonus auf jede Aufladung über **5 USD**")).toEqual([]);
    expect(customerAmountLines("Kunde 1 ohne Geld; neuer Test `test/x.test.ts` (sechs Läufe von `3,21 USD` auf 0).")).toEqual([]);
    expect(customerAmountLines("Es kam eine Aufladung über ***.** USD** an.")).toEqual([]);
    expect(customerAmountLines("Kunde 2 zahlte `*.** USD`.")).toEqual([]);
  });

  it("lets masked amounts through", () => {
    expect(customerAmountLines("Er hat dreimal *.** USD gezahlt, um **:** UTC.")).toEqual([]);
  });

  it("finds no amount of a single customer in the reports about customers", () => {
    const files = scannedFiles();
    expect(files).toContain("docs/kunden/sandbox-kunde-2026-11.md");
    expect(files).toContain("ROADMAP.md");
    const found = files.flatMap((file) =>
      customerAmountLines(readFileSync(join(ROOT, file), "utf-8")).map((line) => `${file}:${line}`),
    );
    expect(found, "paragraphs with an amount of a single customer (rule 8), mask it as *.**").toEqual([]);
  });
});
