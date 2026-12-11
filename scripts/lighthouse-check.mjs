// Runs Lighthouse against the live site (3 mobile + 3 desktop), prints the median of each score and
// metric, writes a table to the job summary, and exits 1 if a median is under its threshold.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';

const URL = process.argv[2] ?? 'https://pokedex.godofshinobi.dev/';
const RUNS = 3;
const MIN = { performance: 85, accessibility: 95, 'best-practices': 95, seo: 95 };
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

mkdirSync('lighthouse', { recursive: true });
const rows = [];
let failed = false;

for (const form of ['mobile', 'desktop']) {
  const reports = [];
  for (let i = 1; i <= RUNS; i++) {
    const out = `lighthouse/${form}-${i}.json`;
    execFileSync('npx', ['--yes', 'lighthouse@13', URL, ...(form === 'desktop' ? ['--preset=desktop'] : []),
      '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new --no-sandbox',
      '--output=json', `--output-path=${out}`, '--quiet'], { stdio: 'inherit' });
    reports.push(JSON.parse(readFileSync(out, 'utf8')));
  }
  const score = (c) => Math.round(median(reports.map((r) => r.categories[c].score * 100)));
  const metric = (id) => median(reports.map((r) => r.audits[id].numericValue));
  const row = { form, ...Object.fromEntries(Object.keys(MIN).map((c) => [c, score(c)])),
    lcp: (metric('largest-contentful-paint') / 1000).toFixed(2), tbt: Math.round(metric('total-blocking-time')), cls: metric('cumulative-layout-shift').toFixed(3) };
  for (const [c, min] of Object.entries(MIN)) if (row[c] < min) { failed = true; console.error(`::error::${form} ${c} is ${row[c]}, below ${min}`); }
  rows.push(row);
}

const table = ['| | Performance | Accessibility | Best practices | SEO | LCP (s) | TBT (ms) | CLS |', '|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.form} | ${r.performance} | ${r.accessibility} | ${r['best-practices']} | ${r.seo} | ${r.lcp} | ${r.tbt} | ${r.cls} |`)].join('\n');
const summary = `### Lighthouse: ${URL}\nMedian of ${RUNS} runs. Minimums: ${Object.entries(MIN).map(([k, v]) => `${k} ${v}`).join(', ')}.\n\n${table}\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
process.exit(failed ? 1 : 0);
