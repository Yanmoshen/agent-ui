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
 * Headless Chrome paints few frames here, so FPS is not used. Instead every
 * requestAnimationFrame callback is counted (an init script wraps rAF): "frames" is how
 * many ran while on screen, "task ms/frame" the task time spent per such frame, and
 * "rAF off" how many still ran off screen (a stopped loop runs none).
 *
 * Pointer effects (batch 5) get a scripted pointer sweep through every effect on the
 * page for the whole window (RepelText also a click, for its shock wave) and
 * ScrollRevealText a scripted scroll down and back; after it, with the pointer parked
 * away (or the page still), a "pointer away" window checks that the shared loop has
 * stopped: no rAF callback and task time near the idle floor. Before the window the
 * pointer is moved along the page's top edge once (see the warm-up note in measure()).
 *
 * Hover effects (batch 6) get a scripted hover in and out: the pointer comes in from
 * outside each effect on the page (every `.aui-fx-hov` root and `.aui-fx-hl` group, in
 * turn), drifts across it (crossing a group's items) and leaves, for the whole window;
 * then the pointer-away window (2 s here) checks that nothing still runs after the leave
 * transitions: no animation, no rAF callback, task time at the idle floor.
 *
 * Pointer-following hover effects (batch 7, `.aui-fx-hp` roots) get the same hover in and
 * out, which sweeps the pointer through each Playground (HoverRipple also clicks once per
 * crossing); the 2 s away window checks that the shared spring loop has stopped.
 *
 * Backgrounds and scroll effects (batch 8, `effects-background-` / `effects-scroll-`): the
 * looping backgrounds and the marquee just run for the window (the pointer still hovers the
 * middle third, which pauses the marquee and brings it back); GoldAura and DotGrid get a
 * pointer sweep through every background on the page, ClickRipple and FlipCard scripted
 * clicks, ScrollReveal and Parallax a scripted scroll down and back. Stories can open with
 * other args than their defaults (ARGS: PaperGrain is measured with its grain animated).
 * The ones that react to the pointer or the scroll get the away window too.
 *
 * Some stories need their own trigger (ACTIONS below: a pointer path for CursorTrail,
 * entering the cards for HoverSplash, 模拟导入 for ChampagneProgress, open then close for
 * WaxSeal) or a longer on-screen window (ON_MS: one-shot
 * scenes are measured until they have finished, so "off screen" starts from rest).
 *
 * Charts (phase 5, `--prefix charts-`): each Playground (and LineChart's 5,000-point
 * LargeData story) gets four windows in turn: "entrance" (重播 at its start, 3 s), "sweep"
 * (the pointer crosses every chart's hit area on the page, 3 s), "update" (随机更新数据, 2 s)
 * and "idle" (1.5 s, 1.5 s after the update: no rAF callback, task time at the idle floor),
 * then off screen as above. Hover must not lay out: up to 60 points every tooltip is
 * rendered once and hover only switches between them, so the sweep allows 1 layout; above
 * that one tooltip is filled per point, so the 5,000-point line allows at most one layout
 * per rAF frame (no forced or extra layouts). Entrances and updates change SVG geometry
 * (one SVG relayout per frame, like the story effects): there the rule is no long task.
 *
 * Distribution and flow charts (phase 5 batch 3) use the same windows. Charts with more than 60
 * items (ScatterChart's 94 and 10,000 points, HeatmapChart's 84 cells, CalendarHeatmap's 365
 * days) fill one tooltip per item, so they take the rule of the 5,000-point line: at most one
 * layout per rAF frame in the sweep.
 *
 * Round charts (phase 5 batch 2: pie, donut, rose, polar bars, radar, gauge, liquid fill) use
 * the same four windows. LiquidFillChart's waves loop by design, so its "idle" window is the
 * wave running on screen: it must still lay nothing out, run no rAF callback and stay at the
 * idle floor, with its wave animations running (CSS transforms on the compositor); off
 * screen they must be paused (no running animation). Every window also counts layouts in
 * idle, and a page error fails the story.
 *
 * Usage:
 *   pnpm build-storybook
 *   node scripts/perf-effects.mjs --prefix effects-text- --out .perf/p4-batch1.md
 *   node scripts/perf-effects.mjs --story effects-text-foiltext--playground --story …
 *   node scripts/perf-effects.mjs --prefix charts- --out .perf/p5-batch1.md
 *   node scripts/perf-effects.mjs --story charts-piechart--playground --story … --out .perf/p5-batch2.md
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
 *   --max-raf-off <n>  pass limit for rAF callbacks off screen (default 0)
 *   --args <args>      story args for every measured story (Storybook `args=` syntax,
 *                      e.g. `rim:!false;floor:0`), for comparing settings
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
const maxRafOff = Number(opt('max-raf-off', 0));
const extraArgs = opt('args', '');

/* ---------- per-story triggers and windows ---------- */
/** Pointer path through every box matching `sel`, spread over `ms`. */
async function pointerPath(page, sel, ms, onBox) {
  const boxes = await page.$$eval(sel, (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const per = ms / Math.max(1, boxes.length);
  for (const b of boxes) {
    const n = Math.max(10, Math.round(per / 25));
    for (let i = 0; i <= n; i++) {
      if (onBox && i === Math.round(n / 2)) await onBox(b);
      const u = i / n;
      await page.mouse.move(
        b.x + b.w * (0.08 + 0.84 * u),
        b.y + b.h * (0.5 + 0.3 * Math.sin(u * Math.PI * 2.3)),
      );
      await wait(per / n);
    }
    await page.mouse.move(1, 1);
  }
}
/** Pointer sweep through every pointer effect on the page, for the whole window. */
const sweep = (click) => async (page, ms) =>
  pointerPath(
    page,
    '.aui-fx-ptr',
    ms,
    click ? (b) => page.mouse.click(b.x + b.w * 0.5, b.y + b.h * 0.5) : undefined,
  );
/** Scroll down through the page and back up again with the wheel. */
async function scrollThrough(page, ms) {
  const steps = Math.round(ms / 50);
  const total = await page.evaluate(
    () => document.scrollingElement.scrollHeight - window.innerHeight,
  );
  const per = (2 * total) / steps;
  await page.mouse.move(640, 400);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, i < steps / 2 ? per : -per);
    await wait(ms / steps);
  }
}
/** Press (and hold a moment) on every element matching `sel`, `rounds` times, over `ms`. */
async function clickEach(page, sel, ms, rounds = 2, hold = 140) {
  const boxes = await page.$$eval(sel, (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const per = ms / Math.max(1, boxes.length * rounds);
  for (let k = 0; k < rounds; k++) {
    for (const b of boxes) {
      const u = k % 2 ? 0.7 : 0.3;
      await page.mouse.move(b.x + b.w * u, b.y + b.h * (1 - u));
      await page.mouse.down();
      await wait(hold);
      await page.mouse.up();
      await wait(Math.max(0, per - hold));
    }
  }
  await page.mouse.move(1, 1);
}
const bgSweep = (page, ms) => pointerPath(page, '.aui-fx-bg', ms);

/** Hover in and out of every hover effect on the page, one after another, for `ms`. */
async function hoverInOut(page, ms, click = false) {
  const sel =
    '.aui-fx-hov:not(.aui-fx-hov .aui-fx-hov), .aui-fx-hl, .aui-fx-hp:not(.aui-fx-hp .aui-fx-hp)';
  const boxes = await page.$$eval(sel, (els) =>
    els
      .filter(
        (e) =>
          e.classList.contains('aui-fx-hl') ||
          e.classList.contains('aui-fx-hp') ||
          !e.closest('.aui-fx-hl'),
      )
      .map((e) => {
        // an icon or label inside a button is hovered through the button
        const host = e.closest('a, button, [role="button"]') ?? e;
        const r = host.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }),
  );
  const per = ms / Math.max(1, boxes.length);
  for (const b of boxes) {
    const cy = b.y + b.h / 2;
    // in from the left, across, out to the right, then a pause outside (the leave)
    await page.mouse.move(b.x - 12, cy);
    const n = Math.max(8, Math.round((per * 0.55) / 30));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      await page.mouse.move(b.x + b.w * (0.06 + 0.88 * u), cy + b.h * 0.12 * Math.sin(u * 5));
      await wait((per * 0.55) / n);
      // running transitions and animations at mid-hover, for the report
      if (i === Math.round(n / 3))
        page.auiAnims = Math.max(page.auiAnims ?? 0, await runningAnimations(page));
      if (click && i === Math.round(n / 2)) {
        await page.mouse.down();
        await page.mouse.up();
      }
    }
    await page.mouse.move(b.x + b.w + 14, cy);
    await page.mouse.move(1, 1);
    await wait(per * 0.45);
  }
}
/** What to add to a chart's name in the report. */
const CHART_NOTE = {
  'charts-linechart--large-data': ' (5,000 points)',
  'charts-scatterchart--large-data': ' (10,000 points)',
  'charts-calendarheatmap--playground': ' (full year, 365 days)',
  'charts-candlestickchart--large-data': ' (2,000 candles, zoom/pan)',
  'charts-networkgraph--large-data': ' (500 nodes / 1,000 links, settle + drag)',
  'charts-wordcloud--large-data': ' (200 words)',
  'charts-mapchart--playground': ' (China, 34 provinces + zoom/pan)',
  'charts-mapchart--world': ' (World, 176 countries + zoom/pan)',
  'charts-mapchart--markers-and-routes': ' (China markers + routes)',
};
const isChart = (id) => id.startsWith('charts-');
const isDisplay = (id) => id.startsWith('data-display-');
const isHover = (id) => id.startsWith('effects-hover-') || id.startsWith('effects-hoverpointer-');
const isAmbient = (id) => id.startsWith('effects-background-') || id.startsWith('effects-scroll-');

/** Stories measured with the pointer (or scroll) away after their window. */
const AWAY = new Set([
  'effects-pointer-spotlighttext--playground',
  'effects-pointer-proximityscale--playground',
  'effects-pointer-repeltext--playground',
  'effects-pointer-imagetext--playground',
  'effects-pointer-scrollrevealtext--playground',
  // batch 8: pointer- and scroll-driven ones must stop once the pointer or page is still
  'effects-background-goldaura--playground',
  'effects-background-dotgrid--playground',
  'effects-scroll-scrollreveal--playground',
  'effects-scroll-parallax--playground',
]);
/**
 * Stories whose effect keeps running by design after the pointer leaves (GoldAura's drift):
 * the away window checks only that the pointer loop stopped (rAF 0, no long task); their
 * task time there is the cost of the running compositor animations, reported as is.
 */
const AWAY_LOOP_ONLY = new Set(['effects-background-goldaura--playground']);
const awaySettle = 2000;
const awayMs = 1500;
/** The hover batch measures 2 s away, after the same settle. */
const awayFor = (id) => (isHover(id) || isAmbient(id) ? 2000 : awayMs);
const hasAway = (id) => AWAY.has(id) || isHover(id);
const ACTIONS = {
  'effects-pointer-spotlighttext--playground': sweep(false),
  'effects-pointer-proximityscale--playground': sweep(false),
  'effects-pointer-repeltext--playground': sweep(true),
  'effects-pointer-imagetext--playground': sweep(false),
  'effects-pointer-scrollrevealtext--playground': scrollThrough,
  // the pointer draws a wave through each trail area for the first two thirds
  'effects-particles-cursortrail--playground': async (page, ms) => {
    await pointerPath(page, '.aui-fx-trail', (ms * 2) / 3);
    await wait(ms / 3);
  },
  // the pointer enters every card from its left edge, one after another
  'effects-particles-hoversplash--playground': async (page, ms) => {
    const boxes = await page.$$eval('.aui-fx-splash', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, h: r.height };
      }),
    );
    const per = ms / (boxes.length + 1);
    for (const b of boxes) {
      await page.mouse.move(b.x - 6, b.y + b.h * 0.45);
      await page.mouse.move(b.x + 10, b.y + b.h * 0.45, { steps: 2 });
      await wait(per);
    }
    await page.mouse.move(1, 1);
    await wait(per);
  },
  // batch 8
  'effects-background-goldaura--playground': bgSweep,
  'effects-background-dotgrid--playground': bgSweep,
  'effects-background-clickripple--playground': (page, ms) => clickEach(page, '.aui-fx-crip', ms),
  'effects-scroll-flipcard--playground': (page, ms) => clickEach(page, '.aui-fx-fc', ms),
  'effects-scroll-scrollreveal--playground': scrollThrough,
  'effects-scroll-parallax--playground': scrollThrough,
  // batch 7: the ripple also gets a click in the middle of each crossing
  'effects-hoverpointer-hoverripple--playground': (page, ms) => hoverInOut(page, ms, true),
  // the 模拟导入 button fills the bar in random steps to 100 (cork pop and foam)
  'effects-story-champagneprogress--playground': async (page, ms) => {
    await page.evaluate(() => document.querySelector('[data-fx-sim]').click());
    await wait(ms);
  },
  // open the letter, then seal it again
  'effects-story-waxseal--playground': async (page, ms) => {
    await page.evaluate(() => document.querySelector('[data-fx-open]').click());
    await wait(ms * 0.45);
    await page.evaluate(() => document.querySelector('[data-fx-close]').click());
    await wait(ms * 0.55);
  },
};
/** Story args other than the defaults (Storybook's `args=` URL syntax). */
const ARGS = {
  'effects-background-papergrain--playground': 'animated:!true;flecks:0.6',
};
/** Trigger labels for the batch 8 report. */
const AMBIENT_TRIGGER = {
  'effects-background-goldaura--playground': 'running + sweep',
  'effects-background-dotgrid--playground': 'sweep',
  'effects-background-papergrain--playground': 'running (animated)',
  'effects-background-flowborder--playground': 'running',
  'effects-background-clickripple--playground': 'clicks',
  'effects-scroll-marquee--playground': 'running + hover pause',
  'effects-scroll-flipcard--playground': 'clicks',
  'effects-scroll-scrollreveal--playground': 'scroll',
  'effects-scroll-parallax--playground': 'scroll',
};
/**
 * Layout allowance per story where the trigger itself lays out once: Celebrate's two
 * buttons each squeeze (any transform animation on the foil button costs one layout, in
 * the sample too) and the page overlay is sized on the first burst. Flat while animating.
 */
const LAYOUT_ALLOW = {
  'effects-particles-celebrate--playground': 3,
};
/**
 * SVG scenes (the story effects) change SVG geometry every frame, and Chrome counts the
 * SVG relayout that follows as one layout per frame: the sample does the same. For them
 * "flat" means no more than one layout per rAF frame (no forced or extra layouts), plus
 * one for the rebuild.
 */
const LAYOUT_PER_FRAME = (id) => id.startsWith('effects-story-');
/** On-screen window per story: one-shots run to their end before the off-screen part. */
const ON_MS = {
  'effects-particles-celebrate--playground': 6000,
  'effects-story-pourtext--playground': 9000,
  'effects-story-goldstamp--playground': 4000,
  'effects-story-inktext--playground': 13000,
  'effects-story-champagneprogress--playground': 10000,
  'effects-story-waxseal--playground': 10000,
};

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
          (e) =>
            e.type === 'story' &&
            e.id.startsWith(prefix) &&
            (e.id.endsWith('--playground') || (isChart(e.id) && e.id.endsWith('--large-data'))),
        )
        .map((e) => e.id);
  return ids.map((id) => ({
    id,
    name: (byId.get(id)?.title?.split('/').pop() ?? id) + (CHART_NOTE[id] ?? ''),
  }));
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
        .filter(
          (a) =>
            a.playState === 'running' &&
            a.effect?.target?.closest?.('.aui-fx, .aui-chart, .aui-dd'),
        ).length,
  );

async function sample(page, cdp, ms, during) {
  const m0 = await metrics(cdp);
  const r0 = await page.evaluate(() => window.__auiRaf);
  const t0 = await page.evaluate(() => performance.now());
  if (during) await during(ms);
  else await wait(ms);
  const m1 = await metrics(cdp);
  const r1 = await page.evaluate(() => window.__auiRaf);
  const t1 = await page.evaluate(() => performance.now());
  const long = await page.evaluate(
    ([a, b]) =>
      window.__auiLongTasks
        .filter((t) => t.start >= a && t.start <= b)
        .map((t) => ({ at: t.start - a, ms: t.duration })),
    [t0, t1],
  );
  const longTasks = long.length;
  const longest = long.length ? Math.max(...long.map((t) => t.ms)) : 0;
  // when each long task started in the window, for the console log (finding the cause)
  const longAt = long.map((t) => `${Math.round(t.ms)} ms @${Math.round(t.at)}`);
  const secs = (t1 - t0) / 1000;
  const frames = r1 - r0;
  return {
    frames,
    taskPerFrame: frames ? ((m1.TaskDuration - m0.TaskDuration) * 1000) / frames : 0,
    layout: m1.LayoutCount - m0.LayoutCount,
    style: m1.RecalcStyleCount - m0.RecalcStyleCount,
    scriptPerSec: ((m1.ScriptDuration - m0.ScriptDuration) * 1000) / secs,
    taskPerSec: ((m1.TaskDuration - m0.TaskDuration) * 1000) / secs,
    longTasks,
    longest,
    longAt,
  };
}

async function measure(context, base, story) {
  const page = await context.newPage();
  await page.addInitScript(() => {
    // Storybook's highlight overlay calls getComputedStyle on every element of the page
    // after each DOM mutation in the story; that is preview tooling, not the effect, and it
    // would bill a scene rebuild ~30 ms at 4× that an app never pays. Mark it as set up.
    globalThis.__STORYBOOK_HIGHLIGHT_INITIALIZED = true;
    window.__auiRaf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        window.__auiRaf++;
        cb(t);
      });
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
  const allArgs = [ARGS[story.id], extraArgs].filter(Boolean).join(';');
  const args = allArgs ? `&args=${allArgs}` : '';
  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story${args}`, {
    waitUntil: 'load',
  });
  await page.waitForSelector('#storybook-root .aui-fx', { timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await wait(1000);

  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable', { timeMode: 'threadTicks' });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await wait(500);

  // pointer stories: the page's first pointer events compile React's delegated
  // pointerover handling and Storybook's mousemove listener (30–130 ms at 4×, before any
  // effect code runs); a real visitor has moved the mouse before, so move it along the
  // top edge first, away from the effects
  if (hasAway(story.id)) {
    for (let x = 4; x <= 400; x += 40) await page.mouse.move(x, 4);
    await page.mouse.move(1, 1);
    await wait(500);
  }

  const box = await page.locator('#storybook-root .aui-fx').first().boundingBox();
  // entrances: a story with a 重播 button is replayed at the start of the window
  const replay = (await page.$('[data-fx-replay]')) !== null;
  let animsOn = await runningAnimations(page);
  const action = ACTIONS[story.id] ?? (isHover(story.id) ? hoverInOut : undefined);
  const on = await sample(page, cdp, ON_MS[story.id] ?? onMs, async (ms) => {
    if (action) {
      await action(page, ms);
      return;
    }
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

  animsOn = Math.max(animsOn, page.auiAnims ?? 0);

  // pointer away: the loop must have stopped once everything settled
  let away = null;
  if (hasAway(story.id)) {
    await page.mouse.move(1, 1);
    await wait(awaySettle);
    away = await sample(page, cdp, awayFor(story.id));
  }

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
    off.frames <= maxRafOff &&
    animsOff === 0 &&
    on.longTasks === 0 &&
    off.longTasks === 0 &&
    on.layout <=
      (LAYOUT_ALLOW[story.id] ?? maxLayout) + (LAYOUT_PER_FRAME(story.id) ? on.frames + 2 : 0) &&
    off.taskPerSec <= maxOff &&
    (!away ||
      (away.frames <= maxRafOff &&
        away.longTasks === 0 &&
        (AWAY_LOOP_ONLY.has(story.id) || away.taskPerSec <= maxOff)));
  const trigger = AMBIENT_TRIGGER[story.id]
    ? AMBIENT_TRIGGER[story.id]
    : story.id.includes('hoverripple')
      ? 'hover in/out + click'
      : story.id.includes('scrollreveal')
        ? 'scroll'
        : isHover(story.id)
          ? 'hover in/out'
          : story.id.startsWith('effects-pointer-')
            ? 'sweep'
            : action
              ? 'pointer'
              : replay
                ? 'replay'
                : 'hover';
  return { ...story, replay, trigger, on, off, away, hidden, animsOn, animsOff, pass };
}

/* ---------- charts (phase 5) ---------- */
/** Layouts allowed in the sweep: 1, or one per rAF frame for tooltips filled per point. */
const CHART_FILLED = new Set([
  'charts-linechart--large-data',
  'charts-scatterchart--large-data',
  // above the pre-render limit of 60: 365 days, 94 points, 84 cells, 2,000 candles, 500 nodes, 200 words
  'charts-calendarheatmap--playground',
  'charts-scatterchart--playground',
  'charts-heatmapchart--playground',
  'charts-candlestickchart--playground',
  'charts-candlestickchart--large-data',
  'charts-networkgraph--large-data',
  'charts-wordcloud--large-data',
  'charts-mapchart--world',
]);
/** Custom sweep actions for batch-4 stress stories (zoom/pan on 2,000 candles, drag on 500-node network). */
const CHART_SWEEP = {
  'charts-candlestickchart--large-data': async (page, ms) => {
    const boxes = await page.$$eval('.aui-chart-hit', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }),
    );
    const per = ms / Math.max(1, boxes.length);
    for (const b of boxes) {
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.45;
      await page.mouse.move(cx, cy);
      // Wheel zoom in & out
      for (let k = 0; k < 5; k++) {
        await page.mouse.wheel(0, -140);
        await wait(per * 0.04);
      }
      // Drag pan left and right
      await page.mouse.down();
      for (let k = 1; k <= 6; k++) {
        await page.mouse.move(cx - k * 18, cy);
        await wait(per * 0.03);
      }
      for (let k = 1; k <= 6; k++) {
        await page.mouse.move(cx - 108 + k * 24, cy);
        await wait(per * 0.03);
      }
      await page.mouse.up();
      for (let k = 0; k < 4; k++) {
        await page.mouse.wheel(0, 140);
        await wait(per * 0.04);
      }
      // Sweep crosshair across the candles
      for (let i = 0; i <= 8; i++) {
        await page.mouse.move(b.x + b.w * (0.12 + 0.76 * (i / 8)), cy);
        await wait(per * 0.03);
      }
      await page.mouse.move(1, 1);
    }
  },
  'charts-networkgraph--large-data': async (page, ms) => {
    const boxes = await page.$$eval('.aui-chart-hit', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }),
    );
    const per = ms / Math.max(1, boxes.length);
    for (const b of boxes) {
      // Hover across cluster then drag near the dense centre (moves node or pans)
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;
      for (let i = 0; i <= 6; i++) {
        await page.mouse.move(b.x + b.w * (0.2 + 0.6 * (i / 6)), cy + (i % 2 ? -24 : 24));
        await wait(per * 0.05);
      }
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      for (let k = 1; k <= 8; k++) {
        await page.mouse.move(cx + k * 10, cy + Math.sin(k) * 14);
        await wait(per * 0.04);
      }
      await page.mouse.up();
      await wait(per * 0.2);
      await page.mouse.move(1, 1);
    }
  },
  'charts-mapchart--playground': mapSweep,
  'charts-mapchart--world': mapSweep,
  'charts-mapchart--markers-and-routes': mapSweep,
};

/** Pointer sweep across regions + wheel zoom in/out + drag pan for MapChart stories. */
async function mapSweep(page, ms) {
  const boxes = await page.$$eval('.aui-chart-hit', (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const per = ms / Math.max(1, boxes.length);
  for (const b of boxes) {
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    // Pointer sweep across provinces/countries
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      await page.mouse.move(
        b.x + b.w * (0.15 + 0.7 * u),
        b.y + b.h * (0.5 + 0.24 * Math.sin(u * Math.PI * 2)),
      );
      await wait(per * 0.035);
    }
    // Wheel zoom in
    await page.mouse.move(cx, cy);
    for (let k = 0; k < 4; k++) {
      await page.mouse.wheel(0, -140);
      await wait(per * 0.04);
    }
    // Drag pan across map and back
    await page.mouse.down();
    for (let k = 1; k <= 5; k++) {
      await page.mouse.move(cx - k * 16, cy - k * 8);
      await wait(per * 0.03);
    }
    for (let k = 1; k <= 5; k++) {
      await page.mouse.move(cx - 80 + k * 20, cy - 40 + k * 10);
      await wait(per * 0.03);
    }
    await page.mouse.up();
    // Wheel zoom back out
    for (let k = 0; k < 4; k++) {
      await page.mouse.wheel(0, 140);
      await wait(per * 0.04);
    }
    await page.mouse.move(1, 1);
  }
}
/** Charts with a loop that runs by design while on screen (the liquid's waves). */
const CHART_LOOP = new Set(['charts-liquidfillchart--playground']);
/** Style recalcs a loop may cause in the 1.5 s idle window (iteration ends, not frames). */
const LOOP_STYLE_MAX = 20;

async function measureChart(context, base, story) {
  const page = await context.newPage();
  await page.addInitScript(() => {
    globalThis.__STORYBOOK_HIGHLIGHT_INITIALIZED = true;
    window.__auiRaf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        window.__auiRaf++;
        cb(t);
      });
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: 'load' });
  await page.waitForSelector('#storybook-root .aui-chart-hit', { timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await wait(2500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable', { timeMode: 'threadTicks' });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await wait(500);
  // warm up the page's first pointer events away from the charts (see measure())
  for (let x = 4; x <= 400; x += 40) await page.mouse.move(x, 4);
  await page.mouse.move(1, 1);
  await wait(500);

  const points = await page.evaluate(
    () => document.querySelectorAll('#storybook-root .aui-chart-tip-panel').length,
  );
  const click = (sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);

  // entrance: 重播 at the start of the window
  let anims = 0;
  const entrance = await sample(page, cdp, onMs, async (ms) => {
    await click('[data-fx-replay]');
    await wait(250);
    anims = await runningAnimations(page);
    await wait(ms - 250);
  });
  // sweep: through every chart's hit area on the page (or custom zoom/pan/drag for stress stories)
  const sweepAction = CHART_SWEEP[story.id];
  const sweepRes = await sample(page, cdp, onMs, (ms) =>
    sweepAction ? sweepAction(page, ms) : pointerPath(page, '.aui-chart-hit', ms),
  );
  await page.mouse.move(1, 1);
  await wait(400);
  // data update
  const update = await sample(page, cdp, 2000, async (ms) => {
    await click('[data-chart-update]');
    await wait(ms);
  });
  // idle: nothing may run
  await wait(1500);
  const idle = await sample(page, cdp, 1500);
  const animsIdle = await runningAnimations(page);

  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '400vh';
    document.body.appendChild(spacer);
    window.scrollTo(0, document.scrollingElement.scrollHeight);
  });
  await wait(600);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('.aui-chart')].every(
      (el) => el.getBoundingClientRect().bottom < 0,
    ),
  );
  const off = await sample(page, cdp, offMs);
  const animsOff = await runningAnimations(page);
  await page.close();

  const filled = CHART_FILLED.has(story.id);
  const loop = CHART_LOOP.has(story.id);
  const sweepLimit = filled ? sweepRes.frames + 2 : maxLayout;
  const long =
    entrance.longTasks + sweepRes.longTasks + update.longTasks + idle.longTasks + off.longTasks;
  const pass =
    hidden &&
    long === 0 &&
    sweepRes.layout <= sweepLimit &&
    idle.frames <= maxRafOff &&
    idle.layout === 0 &&
    // a running loop (the liquid's waves) is reported as is: it must stay on the compositor
    // (no rAF, no layout, style work only at iteration ends, not per frame) and be running
    (loop ? animsIdle > 0 && idle.style <= LOOP_STYLE_MAX : idle.taskPerSec <= maxOff) &&
    errors.length === 0 &&
    off.frames <= maxRafOff &&
    off.taskPerSec <= maxOff &&
    animsOff === 0;
  return {
    ...story,
    points,
    filled,
    entrance,
    sweep: sweepRes,
    update,
    idle,
    off,
    hidden,
    anims,
    animsIdle,
    animsOff,
    loop,
    errors,
    long,
    pass,
  };
}

function chartReport(rows) {
  const large = rows.some((r) => r.filled);
  const filled = rows
    .filter((r) => r.filled)
    .map((r) => r.name)
    .join(', ');
  const big = rows
    .filter((r) => r.id.endsWith('--large-data'))
    .map((r) => r.name)
    .join(' and ');
  const loops = rows.filter((r) => r.loop).map((r) => r.name);
  const lines = [
    `# ${title}`,
    '',
    `Chrome headless, CPU throttled ${throttle}×, Playground stories from storybook-static (each shows the chart on a light and a dark stage)${big ? `, plus ${big}` : ''}. ` +
      `Four windows in turn: "entrance" (${onMs / 1000} s, 重播 clicked at its start), "sweep" (${onMs / 1000} s, the pointer crosses every chart's hit area on the page), ` +
      `"update" (2 s, 随机更新数据 clicked at its start) and "idle" (1.5 s, starting 1.5 s after the update ended), then "off screen" (${offMs / 1000} s after scrolling the charts out of view). ` +
      `Pass: no long task in any window; sweep layouts ≤ ${maxLayout} (pre-rendered tooltips)${large ? ` or ≤ one per rAF frame where one tooltip is filled per item (${filled})` : ''}; ` +
      `idle and off screen: no rAF callback, no layout in idle and task time ≤ ${maxOff} ms/s (a static page idles at 1–4 ms/s here); no chart animation still running off screen; no page error. ` +
      (loops.length
        ? `${loops.join(', ')}: the waves loop by design, so its idle window is the wave running on screen ("idle anims" > 0: its CSS wave animations are running). There the rule is compositor-only: no rAF callback, no layout and at most ${LOOP_STYLE_MAX} style recalcs (iteration ends, not one per frame); its task time is reported as is (Chrome's frame work for any running animation, like the always-on loops of phase 4 batch 8). Off screen the waves must be paused. `
        : '') +
      `Entrances and updates change SVG geometry, which Chrome lays out once per frame; there the rule is no long task. ` +
      `"tooltips" is the number of pre-rendered tooltip bodies on the page${large ? ' ("filled" = one tooltip filled per point)' : ''}.`,
    '',
    '| chart | tooltips | entrance task ms/s | entrance rAF | entrance layouts | sweep layouts | sweep style recalcs | sweep task ms/s | sweep rAF | update task ms/s | update rAF | long tasks | idle task ms/s | idle rAF | idle layouts | idle style recalcs | idle anims | off-screen task ms/s | off rAF | animations at entrance → off | pass |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |',
    ...rows.map(
      (r) =>
        `| ${r.name} | ${r.filled ? 'filled' : r.points} | ${f1(r.entrance.taskPerSec)} | ${r.entrance.frames} | ${r.entrance.layout} | ` +
        `${r.sweep.layout} | ${r.sweep.style} | ${f1(r.sweep.taskPerSec)} | ${r.sweep.frames} | ${f1(r.update.taskPerSec)} | ${r.update.frames} | ` +
        `${r.long} | ${f1(r.idle.taskPerSec)} | ${r.idle.frames} | ${r.idle.layout} | ${r.idle.style} | ${r.animsIdle}${r.loop ? ' (wave)' : ''} | ${f1(r.off.taskPerSec)} | ${r.off.frames} | ${r.anims} → ${r.animsOff} | ${r.pass ? 'pass' : 'FAIL'} |`,
    ),
    '',
    `Generated ${new Date().toISOString()} by scripts/perf-effects.mjs.`,
    '',
  ];
  return lines.join('\n');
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
      `Pointer effects: "sweep" moves the pointer through every effect on the page for the whole window (RepelText also clicks once per effect), "scroll" wheels the page down and back; ` +
      `Hover effects: "hover in/out" moves the pointer in from outside each effect on the page, across it and out again, one after another, for the whole window. ` +
      `Backgrounds and scroll effects: "running" lets the loops run (the pointer still hovers the middle third: the marquee eases to a stop and back), "sweep" moves the pointer through every background, "clicks" presses each ripple or card, "scroll" wheels the page down and back. ` +
      `Then, ${awaySettle / 1000} s after the pointer left (or the scroll stopped), a ${awayMs / 1000} s "away" window (2 s for hover effects): the shared loop must have stopped (rAF 0) with task time near the idle floor. ` +
      `Off screen: ${offMs / 1000} s after scrolling the effect out of view. ` +
      `Pass: no long tasks, layouts ≤ ${maxLayout} while on screen, off-screen task time ≤ ${maxOff} ms/s, ` +
      `no rAF callback off screen (≤ ${maxRafOff}) and no effect animation still running off screen. ` +
      `"frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running ` +
      `animations inside the effects (each Playground shows the effect twice: light and dark stage); ` +
      `0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, ` +
      `so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page ` +
      `(it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).`,
    '',
    '| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | away task ms/s | rAF away | off-screen task ms/s | rAF off | animations on → off | pass |',
    '| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |',
    ...rows.map(
      (r) =>
        `| ${r.name} | ${r.trigger} | ${r.on.layout} | ${r.on.style} | ${f1(r.on.scriptPerSec)} | ${f1(r.on.taskPerSec)} | ` +
        `${r.on.frames} | ${f1(r.on.taskPerFrame)} | ${r.on.longTasks + r.off.longTasks + (r.away?.longTasks ?? 0)} | ${r.away ? f1(r.away.taskPerSec) : '—'} | ${r.away ? r.away.frames : '—'} | ${f1(r.off.taskPerSec)} | ${r.off.frames} | ${r.animsOn} → ${r.animsOff} | ${r.pass ? 'pass' : 'FAIL'} |`,
    ),
    '',
    `Generated ${new Date().toISOString()} by scripts/perf-effects.mjs.`,
    '',
  ];
  return lines.join('\n');
}

/* ---------- data display (phase 5 · batch 6 & batch 7) ---------- */
const DISPLAY_SCENARIO = {
  'data-display-virtuallist--playground': '10,000 rows scroll sweep',
  'data-display-countdown--playground': 'active ticking (1 s)',
  'data-display-statistic--playground': 'count-up entrance + update',
  'data-display-accordion--playground': 'expand/collapse sweep',
  'data-display-collapsible--playground': 'expand/collapse sweep',
  'data-display-datatable--playground': '5,000 rows sort + filter + scroll',
  'data-display-tree--playground': '1,000 nodes expand/collapse + search',
  'data-display-carousel--playground': 'autoplay active + hover pause',
  'data-display-kanban--playground': 'card drag + move sweep',
  'data-display-watermark--playground': 'mount + anti-tamper guard',
};

async function measureDisplay(context, base, story) {
  const page = await context.newPage();
  await page.addInitScript(() => {
    globalThis.__STORYBOOK_HIGHLIGHT_INITIALIZED = true;
    window.__auiRaf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        window.__auiRaf++;
        cb(t);
      });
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: 'load' });
  await page.waitForSelector('#storybook-root .aui-dd', { timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await wait(1200);

  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable', { timeMode: 'threadTicks' });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await wait(500);

  // warm up pointer events away from components
  for (let x = 4; x <= 400; x += 40) await page.mouse.move(x, 4);
  await page.mouse.move(1, 1);
  await wait(400);

  const isVirtual = story.id.includes('virtuallist');
  const isCountdown = story.id.includes('countdown');
  const isStatistic = story.id.includes('statistic');
  const isAccordion = story.id.includes('accordion');
  const isCollapsible = story.id.includes('collapsible');
  const isDataTable = story.id.includes('datatable');
  const isTree = story.id.includes('tree');
  const isCarousel = story.id.includes('carousel');
  const isKanban = story.id.includes('kanban');
  const isWatermark = story.id.includes('watermark');

  let maxRowsPerList = null;
  const sampleDomRows = async () => {
    if (isVirtual) {
      const counts = await page.$$eval('.aui-vlist', (els) =>
        els.map((el) => el.querySelectorAll('.aui-vlist-row').length),
      );
      const m = Math.max(0, ...counts);
      maxRowsPerList = maxRowsPerList == null ? m : Math.max(maxRowsPerList, m);
    } else if (isDataTable) {
      const counts = await page.$$eval('.aui-dt', (els) =>
        els.map((el) => el.querySelectorAll('.aui-dt-row').length),
      );
      const m = Math.max(0, ...counts);
      maxRowsPerList = maxRowsPerList == null ? m : Math.max(maxRowsPerList, m);
    } else if (isTree) {
      const counts = await page.$$eval('.aui-tree-wrap', (els) =>
        els.map((el) => el.querySelectorAll('.aui-tree-item').length),
      );
      const m = Math.max(0, ...counts);
      maxRowsPerList = maxRowsPerList == null ? m : Math.max(maxRowsPerList, m);
    }
  };

  await sampleDomRows();

  const active = await sample(page, cdp, onMs, async (ms) => {
    if (isVirtual) {
      const vpBoxes = await page.$$eval('.aui-vlist-viewport', (els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height };
        }),
      );
      // Wheel sweep on first viewport + programmatic jump sweep across 10,000 rows
      const b = vpBoxes[0];
      if (b) {
        await page.mouse.move(b.x + b.w / 2, b.y + b.h / 2);
        for (let k = 0; k < 10; k++) {
          await page.mouse.wheel(0, 650);
          await wait(ms * 0.035);
          await sampleDomRows();
        }
      }
      const targets = [0.25, 0.5, 0.75, 0.99, 0.5, 0];
      for (const ratio of targets) {
        await page.evaluate((r) => {
          document.querySelectorAll('.aui-vlist-viewport').forEach((vp) => {
            vp.scrollTop = Math.floor((vp.scrollHeight - vp.clientHeight) * r);
          });
        }, ratio);
        await wait(ms * 0.08);
        await sampleDomRows();
      }
      await page.mouse.move(1, 1);
      await wait(ms * 0.12);
      return;
    }

    if (isDataTable) {
      // 1. Sort ascending & descending on 5,000 rows
      await page.evaluate(() => {
        document.querySelector('.aui-dt-sort-btn[data-sort-col="amount"]')?.click();
      });
      await wait(ms * 0.14);
      await sampleDomRows();
      await page.evaluate(() => {
        document.querySelector('.aui-dt-sort-btn[data-sort-col="amount"]')?.click();
      });
      await wait(ms * 0.14);
      // 2. Global search filter + clear (blur afterwards so blinking caret doesn't repaint during idle)
      const searchInput = page.locator('.aui-dt-search input').first();
      await searchInput.fill('上海');
      await wait(ms * 0.16);
      await sampleDomRows();
      await searchInput.fill('');
      await searchInput.blur();
      await wait(ms * 0.14);
      // 3. Scroll sweep across virtualized 5,000 rows
      for (const ratio of [0.25, 0.6, 0.95, 0]) {
        await page.evaluate((r) => {
          const vp = document.querySelector('.aui-dt .aui-tbl-scroll');
          if (vp) vp.scrollTop = Math.floor((vp.scrollHeight - vp.clientHeight) * r);
        }, ratio);
        await wait(ms * 0.09);
        await sampleDomRows();
      }
      await wait(ms * 0.06);
      return;
    }

    if (isTree) {
      // 1. Toggle expand/collapse on visible parent nodes
      for (let k = 0; k < 4; k++) {
        await page.evaluate((idx) => {
          const toggles = document.querySelectorAll('.aui-tree-toggle:not(.is-leaf)');
          toggles[idx % Math.max(1, toggles.length)]?.click();
        }, k);
        await wait(ms * 0.1);
        await sampleDomRows();
      }
      // 2. Search filter sweep across 1,000 nodes + clear (blur afterwards so blinking caret doesn't repaint during idle)
      const searchInput = page.locator('.aui-tree-search input').first();
      await searchInput.fill('核心研发');
      await wait(ms * 0.18);
      await sampleDomRows();
      await searchInput.fill('');
      await searchInput.blur();
      await wait(ms * 0.14);
      // 3. Scroll sweep across virtualized tree
      for (const ratio of [0.35, 0.8, 0]) {
        await page.evaluate((r) => {
          const vp = document.querySelector('.aui-tree-viewport');
          if (vp) vp.scrollTop = Math.floor((vp.scrollHeight - vp.clientHeight) * r);
        }, ratio);
        await wait(ms * 0.08);
        await sampleDomRows();
      }
      return;
    }

    if (isCarousel) {
      // Let autoplay advance naturally for first half
      await wait(ms * 0.55);
      // Hover first carousel to verify hover pause
      const box = await page.locator('.aui-car').first().boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      }
      await wait(ms * 0.35);
      await page.mouse.move(1, 1);
      await wait(ms * 0.1);
      return;
    }

    if (isKanban) {
      // Pointer drag first card to second column + quick-move back
      const cardBox = await page.locator('.aui-kb-card').first().boundingBox();
      const col2Box = await page.locator('.aui-kb-col').nth(1).boundingBox();
      if (cardBox && col2Box) {
        const sx = cardBox.x + cardBox.width / 2;
        const sy = cardBox.y + cardBox.height / 2;
        const tx = col2Box.x + col2Box.width / 2;
        const ty = col2Box.y + 90;
        await page.mouse.move(sx, sy);
        await page.mouse.down();
        const steps = 10;
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          await page.mouse.move(sx + (tx - sx) * u, sy + (ty - sy) * u);
          await wait(ms * 0.04);
        }
        await page.mouse.up();
        await wait(ms * 0.25);
      }
      // Click quick-move button on a card
      await page.evaluate(() => {
        document.querySelector('.aui-kb-move-btn:not(:disabled)')?.click();
      });
      await wait(ms * 0.35);
      await page.mouse.move(1, 1);
      return;
    }

    if (isWatermark) {
      // Tamper inline style and remove watermark layer to verify MutationObserver restore
      await wait(ms * 0.25);
      await page.evaluate(() => {
        const layer = document.querySelector('.aui-wm-layer');
        if (layer) layer.setAttribute('style', 'display:none;opacity:0');
      });
      await wait(ms * 0.25);
      await page.evaluate(() => {
        document.querySelector('.aui-wm-layer')?.remove();
      });
      await wait(ms * 0.5);
      return;
    }

    if (isStatistic) {
      await page.evaluate(() => {
        document.querySelectorAll('[data-fx-replay]').forEach((b) => b.click());
      });
      await wait(ms * 0.48);
      await page.evaluate(() => {
        document.querySelectorAll('[data-dd-update]').forEach((b) => b.click());
      });
      await wait(ms * 0.52);
      return;
    }

    if (isAccordion) {
      const n = await page.locator('.aui-acc-trigger').count();
      const rounds = 2;
      const step = ms / Math.max(1, n * rounds);
      for (let r = 0; r < rounds; r++) {
        for (let i = 0; i < n; i++) {
          await page.evaluate((idx) => {
            document.querySelectorAll('.aui-acc-trigger')[idx]?.click();
          }, i);
          await wait(step);
        }
      }
      return;
    }

    if (isCollapsible) {
      const n = await page.locator('.aui-col-trigger').count();
      const rounds = 4;
      const step = ms / Math.max(1, n * rounds);
      for (let r = 0; r < rounds; r++) {
        for (let i = 0; i < n; i++) {
          await page.evaluate((idx) => {
            document.querySelectorAll('.aui-col-trigger')[idx]?.click();
          }, i);
          await wait(step);
        }
      }
      return;
    }

    // Countdown: active ticking on screen for full window
    await wait(ms);
  });

  // Pause active timers for idle verification (Countdown via pause button; Carousel via focus/hover pause)
  if (isCountdown) {
    await page.evaluate(() => {
      document.querySelectorAll('[data-dd-pause]').forEach((b) => b.click());
    });
  }
  if (isCarousel) {
    // Pause all carousels via mouseenter / hover so idle verifies hover-paused state
    await page.evaluate(() => {
      document.querySelectorAll('.aui-car').forEach((el) => {
        el.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }));
        el.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }));
      });
    });
  }

  await wait(1500);
  const idle = await sample(page, cdp, 1500);
  const animsIdle = await runningAnimations(page);

  // Resume active timers before scrolling off screen so off-screen pause is verified on live timers
  if (isCountdown) {
    await page.evaluate(() => {
      document.querySelectorAll('[data-dd-pause]').forEach((b) => b.click());
    });
    await wait(250);
  }
  if (isCarousel) {
    await page.evaluate(() => {
      document.querySelectorAll('.aui-car').forEach((el) => {
        el.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true }));
        el.dispatchEvent(new window.FocusEvent('focusout', { bubbles: true }));
      });
    });
    await page.mouse.move(1, 1);
    await wait(250);
  }

  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '400vh';
    document.body.appendChild(spacer);
    window.scrollTo(0, document.scrollingElement.scrollHeight);
  });
  await wait(600);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('.aui-dd')].every((el) => el.getBoundingClientRect().bottom < 0),
  );
  const off = await sample(page, cdp, offMs);
  const animsOff = await runningAnimations(page);
  await page.close();

  const long = active.longTasks + idle.longTasks + off.longTasks;
  const domOk =
    (!isVirtual && !isDataTable && !isTree) ||
    (maxRowsPerList != null && maxRowsPerList > 0 && maxRowsPerList <= 45);
  const pass =
    hidden &&
    errors.length === 0 &&
    long === 0 &&
    domOk &&
    idle.frames <= maxRafOff &&
    idle.taskPerSec <= maxOff &&
    off.frames <= maxRafOff &&
    off.taskPerSec <= maxOff &&
    animsOff === 0;

  return {
    ...story,
    scenario: DISPLAY_SCENARIO[story.id] ?? 'interactive',
    active,
    idle,
    off,
    maxRowsPerList,
    animsIdle,
    animsOff,
    hidden,
    errors,
    long,
    pass,
  };
}

function displayReport(rows) {
  const lines = [
    `# ${title}`,
    '',
    `Chrome headless, CPU throttled ${throttle}×, Playground stories from storybook-static (each renders on a light and dark stage). ` +
      `Three windows per story: "active" (${onMs / 1000} s interaction/ticking), "idle" (1.5 s after 1.5 s settle; Countdown and Carousel autoplay are paused here to verify paused idle), and "off screen" (${offMs / 1000} s after scrolling out of view; Countdown and Carousel are resumed before scrolling off screen to verify off-screen pause). ` +
      `Pass rules: 0 long tasks in any window, idle & off-screen ≤ ${maxOff} ms/s with ≤ ${maxRafOff} rAF callbacks and 0 running animations off screen, windowed DOM rows per list/table/tree ≤ 45, no page errors.`,
    '',
    '| component | active scenario | active task ms/s | active rAF | max DOM rows | long tasks | idle task ms/s | idle rAF | off-screen task ms/s | off rAF | anims off | pass |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |',
    ...rows.map(
      (r) =>
        `| ${r.name} | ${r.scenario} | ${f1(r.active.taskPerSec)} | ${r.active.frames} | ${r.maxRowsPerList ?? '—'} | ${r.long} | ${f1(r.idle.taskPerSec)} | ${r.idle.frames} | ${f1(r.off.taskPerSec)} | ${r.off.frames} | ${r.animsOff} | ${r.pass ? 'pass' : 'FAIL'} |`,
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
    if (isChart(s.id)) {
      const r = await measureChart(context, base, s);
      rows.push(r);
      const la = (w) => (w.longAt.length ? ` [${w.longAt.join(', ')}]` : '');
      console.log(
        `${r.pass ? 'pass' : 'FAIL'}  ${r.name.padEnd(20)} entrance ${f1(r.entrance.taskPerSec)} ms/s layout ${r.entrance.layout}${la(r.entrance)}  ` +
          `sweep layout ${r.sweep.layout} style ${r.sweep.style} ${f1(r.sweep.taskPerSec)} ms/s frames ${r.sweep.frames}${la(r.sweep)}  ` +
          `update ${f1(r.update.taskPerSec)} ms/s${la(r.update)}  idle ${f1(r.idle.taskPerSec)} ms/s rAF ${r.idle.frames}  ` +
          `idle layout ${r.idle.layout} style ${r.idle.style} anims ${r.animsIdle}  off ${f1(r.off.taskPerSec)} ms/s rAF ${r.off.frames}  anims ${r.anims}→${r.animsOff}${r.hidden ? '' : '  (chart still visible!)'}${r.errors.length ? `  errors: ${r.errors.join(' | ')}` : ''}`,
      );
      continue;
    }
    if (isDisplay(s.id)) {
      const r = await measureDisplay(context, base, s);
      rows.push(r);
      const la = (w) => (w.longAt.length ? ` [${w.longAt.join(', ')}]` : '');
      console.log(
        `${r.pass ? 'pass' : 'FAIL'}  ${r.name.padEnd(16)} active ${f1(r.active.taskPerSec)} ms/s rAF ${r.active.frames}${r.maxRowsPerList != null ? ` rows ${r.maxRowsPerList}` : ''}${la(r.active)}  ` +
          `idle ${f1(r.idle.taskPerSec)} ms/s rAF ${r.idle.frames}${la(r.idle)}  ` +
          `off ${f1(r.off.taskPerSec)} ms/s rAF ${r.off.frames} anims ${r.animsOff}${la(r.off)}${r.hidden ? '' : '  (still visible!)'}${r.errors.length ? `  errors: ${r.errors.join(' | ')}` : ''}`,
      );
      continue;
    }
    const r = await measure(context, base, s);
    rows.push(r);
    console.log(
      `${r.pass ? 'pass' : 'FAIL'}  ${r.name.padEnd(16)} layout ${r.on.layout}  style ${r.on.style}  ` +
        `script ${f1(r.on.scriptPerSec)}  task ${f1(r.on.taskPerSec)} ms/s  frames ${r.on.frames} (${f1(r.on.taskPerFrame)} ms/f)  long ${r.on.longTasks + r.off.longTasks} (max ${Math.round(Math.max(r.on.longest, r.off.longest))} ms)${r.on.longAt.length ? ` [on: ${r.on.longAt.join(', ')}]` : ''}${r.off.longAt.length ? ` [off: ${r.off.longAt.join(', ')}]` : ''}  ` +
        `${r.away ? `away ${f1(r.away.taskPerSec)} ms/s rAF ${r.away.frames}${r.away.longAt.length ? ` [away: ${r.away.longAt.join(', ')}]` : ''}  ` : ''}off ${f1(r.off.taskPerSec)} ms/s  rAF off ${r.off.frames}  anims ${r.animsOn}→${r.animsOff}${r.hidden ? '' : '  (effect still visible!)'}`,
    );
  }
} finally {
  await browser.close();
  server.close();
}

await mkdir(dirname(outFile), { recursive: true });
await writeFile(
  outFile,
  rows.every((r) => isChart(r.id))
    ? chartReport(rows)
    : rows.every((r) => isDisplay(r.id))
      ? displayReport(rows)
      : report(rows),
);
console.log(`wrote ${outFile}`);
process.exit(rows.every((r) => r.pass) ? 0 : 1);
