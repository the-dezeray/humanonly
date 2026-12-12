#!/usr/bin/env node
/**
 * Send scripted sessions to a running HumanOnly instance and print the
 * assessments, so the same API can be exercised without a browser.
 *
 * Start the app first (pnpm dev), then:
 *   pnpm simulate
 *   pnpm simulate -- --base http://localhost:3001 --article art_long_field
 *
 * Each session is a normal POST /api/demo/simulate request. The response is
 * the real assessment produced by the production scoring rules.
 */

const args = process.argv.slice(2);

function argValue(name, fallback) {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  return args[index + 1] ?? fallback;
}

const base = (argValue("--base", process.env.HUMANONLY_BASE ?? "http://localhost:3000")).replace(
  /\/$/,
  "",
);
const articleId = argValue("--article", "art_quiet_web");
const kinds = ["human", "keyboard", "scripted", "headless"];

const RESET = "\u001b[0m";
const DIM = "\u001b[2m";
const BOLD = "\u001b[1m";
const GREEN = "\u001b[32m";
const AMBER = "\u001b[33m";
const RED = "\u001b[31m";

const colorFor = (kind) =>
  kind === "human" || kind === "keyboard" ? GREEN : kind === "scripted" ? AMBER : RED;

const pad = (value, width) => String(value).padEnd(width);

async function send(kind) {
  const response = await fetch(`${base}/api/demo/simulate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, articleId }),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${kind}: HTTP ${response.status} — ${text.slice(0, 240)}`);
  }
  return JSON.parse(text);
}

console.log(`${BOLD}HumanOnly simulation${RESET} ${DIM}${base}${RESET}`);
console.log(`${DIM}article ${articleId} · ${kinds.length} sessions${RESET}\n`);

const rows = [];

for (const kind of kinds) {
  try {
    const result = await send(kind);
    const { assessment } = result;
    rows.push({
      kind,
      label: kind,
      score: assessment.score,
      state: assessment.state,
      confidence: `${Math.round(assessment.confidence * 100)}%`,
      headline: assessment.headline,
    });
  } catch (error) {
    rows.push({
      kind,
      label: kind,
      score: "—",
      state: "error",
      confidence: "—",
      headline: error instanceof Error ? error.message : String(error),
    });
  }
}

for (const row of rows) {
  const color = colorFor(row.kind);
  console.log(
    `${color}${pad(row.label, 10)}${RESET} ${BOLD}${pad(row.score, 4)}${RESET} ${pad(
      row.state,
      11,
    )} ${DIM}confidence ${row.confidence}${RESET}`,
  );
  console.log(`  ${row.headline}`);
}

const supported = rows.filter((row) => row.state === "supported").length;
const suspicious = rows.filter((row) => row.state === "suspicious").length;

console.log(
  `\n${DIM}${rows.length} sessions assessed · ${supported} supported · ${suspicious} suspicious${RESET}`,
);
console.log(
  `${DIM}The keyboard-only session receives alternative-input credit; the headless`,
);
console.log(`session is flagged and excluded from the article trust score.${RESET}`);
