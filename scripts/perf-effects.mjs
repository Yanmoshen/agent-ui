#!/usr/bin/env node
/*
 * Effect performance check, reusable across batches.
 *
 * Serves storybook-static locally, opens each Playground story in headless Chrome
 * (Playwright) and reads Chrome DevTools Protocol metrics with the CPU throttled:
 *
 *   on screen   sample `Performance.getMetrics` over a window while the effect runs;
 *               a story with a `[data-fx-replay]` button (the entrances) is replayed at
 *               the start of the window, otherwise the pointer hovers the effect for
 *               the middle third, so hover transitions are measured too; long tasks
 *               come from a PerformanceObserver
 *   off screen  scroll the effect out of view and sample again: a paused effect should
 *               leave task time near zero and no running animations
 *
 * Headless Chrome paints few frames here, so FPS is not used.
 *
 * Usage:
 *   pnpm build-storybook
 *   node scripts/perf-effects.mjs --prefix effects-text- --out .perf/p4-batch1.md
 *   node scripts/perf-effects.mjs --story effects-text-foiltext--playground --story …
 *
 * Options (all optional):
 *   --prefix <id>      story-id prefix; every matching "--playground" story is measured
 *   --story <id>       an exact story id (repeatable); overrides --prefix
 *   --out <file>       Markdown report path (default .perf/effects.md)
 *   --title <text>     report heading
 *   --dir <path>       static Storybook folder (default storybook-static)
 *   --throttle <n>     CPU slowdown factor (default 4)
 *   --on <ms>          on-screen window (default 3000)
 *   --off <ms>         off-screen window (default 2000)
 *   --max-off <ms/s>   pass limit for off-screen task time (default 5: a static page idles
 *                      at 1–4 ms/s here at 4×, from the Storybook runtime and GC)
 *   --max-layout <n>   pass limit for layouts during the on-screen window (default 1)
 *
 * Exits 1 when any story fails, so it can gate a batch.
 */
/* global window, document -- used inside page.evaluate callbacks, which run in the browser */
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright';

/* ---------- arguments ---------- */
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
};
const many = (name) => argv.flatMap((a, i) => (a === `--${name}` ? [argv[i + 1]] : []));

const root = resolve(opt('dir', 'storybook-static'));
const prefix = opt('prefix', 'effects-');
const explicit = many('story').filter(Boolean);
const outFile = resolve(opt('out', '.perf/effects.md'));
const title = opt('title', 'Effects performance');
const throttle = Number(opt('throttle', 4));
const onMs = Number(opt('on', 3000));
const offMs = Number(opt('off', 2000));
const maxOff = Number(opt('max-off', 5));
const maxLayout = Number(opt('max-layout', 1));

/* ---------- static server ---------- */
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
};

function serve(dir) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://x');
      let file = normalize(join(dir, decodeURIComponent(url.pathname)));
      if (!file.startsWith(dir)) throw new Error('outside root');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

/* ---------- story list ---------- */
async function stories() {
  const index = JSON.parse(await readFile(join(root, 'index.json'), 'utf8'));
  const entries = Object.values(index.entries ?? index.stories ?? {});
  const byId = new Map(entries.map((e) => [e.id, e]));
  const ids = explicit.length
    ? explicit
    : entries
        .filter(
          (e) => e.type === 'story' && e.id.startsWith(prefix) && e.id.endsWith('--playground'),
        )
        .map((e) => e.id);
  return ids.map((id) => ({ id, name: byId.get(id)?.title?.split('/').pop() ?? id }));
}

/* ---------- measuring ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const WATCHED = ['LayoutCount', 'RecalcStyleCount', 'ScriptDuration', 'TaskDuration'];

async function metrics(cdp) {
  const { metrics: list } = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(
    list.filter((m) => WATCHED.includes(m.name)).map((m) => [m.name, m.value]),
  );
}

/** Animations running inside the effects right now (CSS and Web Animations). */
const runningAnimations = (page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.aui-fx')).length,
  );

async function sample(page, cdp, ms, during) {
  const m0 = await metrics(cdp);
  const t0 = await page.evaluate(() => performance.now());
  if (during) await during(ms);
  else await wait(ms);
  const m1 = await metrics(cdp);
  const t1 = await page.evaluate(() => performance.now());
  const longTasks = await page.evaluate(
    ([a, b]) => window.__auiLongTasks.filter((t) => t.start >= a && t.start <= b).length,
    [t0, t1],
  );
  const secs = (t1 - t0) / 1000;
  return {
    layout: m1.LayoutCount - m0.LayoutCount,
    style: m1.RecalcStyleCount - m0.RecalcStyleCount,
    scriptPerSec: ((m1.ScriptDuration - m0.ScriptDuration) * 1000) / secs,
    taskPerSec: ((m1.TaskDuration - m0.TaskDuration) * 1000) / secs,
    longTasks,
  };
}

async function measure(context, base, story) {
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__auiLongTasks = [];
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          window.__auiLongTasks.push({ start: e.startTime, duration: e.duration });
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      /* longtask unsupported */
    }
  });
  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: 'load' });
  await page.waitForSelector('#storybook-root .aui-fx', { timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await wait(1000);

  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable', { timeMode: 'threadTicks' });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await wait(500);

  const box = await page.locator('#storybook-root .aui-fx').first().boundingBox();
  // entrances: a story with a 重播 button is replayed at the start of the window
  const replay = (await page.$('[data-fx-replay]')) !== null;
  let animsOn = await runningAnimations(page);
  const on = await sample(page, cdp, onMs, async (ms) => {
    if (replay) {
      await page.evaluate(() => document.querySelector('[data-fx-replay]').click());
      await wait(300);
      animsOn = Math.max(animsOn, await runningAnimations(page));
      await wait(ms - 300);
      return;
    }
    // hover the effect for the middle third of the window
    await wait(ms / 3);
    if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await wait(ms / 3);
    await page.mouse.move(1, 1);
    await wait(ms / 3);
  });

  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '400vh';
    document.body.appendChild(spacer);
    window.scrollTo(0, document.scrollingElement.scrollHeight);
  });
  await wait(600);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('.aui-fx')].every((el) => el.getBoundingClientRect().bottom < 0),
  );
  const off = await sample(page, cdp, offMs);
  const animsOff = await runningAnimations(page);
  await page.close();

  const pass =
    hidden &&
    animsOff === 0 &&
    on.longTasks === 0 &&
    off.longTasks === 0 &&
    on.layout <= maxLayout &&
    off.taskPerSec <= maxOff;
  return { ...story, replay, on, off, hidden, animsOn, animsOff, pass };
}

/* ---------- report ---------- */
const f1 = (n) => n.toFixed(1);

function report(rows) {
  const lines = [
    `# ${title}`,
    '',
    `Chrome headless, CPU throttled ${throttle}×, Playground stories from storybook-static. ` +
      `On screen: ${onMs / 1000} s; stories with a 重播 button are replayed at its start ` +
      `(the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. ` +
      `Off screen: ${offMs / 1000} s after scrolling the effect out of view. ` +
      `Pass: no long tasks, layouts ≤ ${maxLayout} while on screen, off-screen task time ≤ ${maxOff} ms/s ` +
      `and no effect animation still running off screen. "animations on → off" counts running ` +
      `animations inside the effects (each Playground shows the effect twice: light and dark stage); ` +
      `0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, ` +
      `so the off-screen limit sits just above that floor.`,
    '',
    '| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | long tasks | off-screen task ms/s | animations on → off | pass |',
    '| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |',
    ...rows.map(
      (r) =>
        `| ${r.name} | ${r.replay ? 'replay' : 'hover'} | ${r.on.layout} | ${r.on.style} | ${f1(r.on.scriptPerSec)} | ${f1(r.on.taskPerSec)} | ` +
        `${r.on.longTasks + r.off.longTasks} | ${f1(r.off.taskPerSec)} | ${r.animsOn} → ${r.animsOff} | ${r.pass ? 'pass' : 'FAIL'} |`,
    ),
    '',
    `Generated ${new Date().toISOString()} by scripts/perf-effects.mjs.`,
    '',
  ];
  return lines.join('\n');
}

/* ---------- main ---------- */
const list = await stories();
if (list.length === 0) {
  console.error(
    `No stories found (prefix "${prefix}") in ${root}. Run pnpm build-storybook first.`,
  );
  process.exit(1);
}
const server = await serve(root);
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
} catch {
  browser = await chromium.launch({ headless: true });
}
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  reducedMotion: 'no-preference',
});

const rows = [];
try {
  for (const s of list) {
    const r = await measure(context, base, s);
    rows.push(r);
    console.log(
      `${r.pass ? 'pass' : 'FAIL'}  ${r.name.padEnd(16)} layout ${r.on.layout}  style ${r.on.style}  ` +
        `script ${f1(r.on.scriptPerSec)}  task ${f1(r.on.taskPerSec)} ms/s  long ${r.on.longTasks + r.off.longTasks}  ` +
        `off ${f1(r.off.taskPerSec)} ms/s  anims ${r.animsOn}→${r.animsOff}${r.hidden ? '' : '  (effect still visible!)'}`,
    );
  }
} finally {
  await browser.close();
  server.close();
}

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, report(rows));
console.log(`wrote ${outFile}`);
process.exit(rows.every((r) => r.pass) ? 0 : 1);
