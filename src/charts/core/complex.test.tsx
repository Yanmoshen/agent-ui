import { describe, expect, it } from 'vitest';
import { createCloudLayout } from './cloud';
import {
  addDays,
  dependencyPath,
  diffDays,
  ganttTimeTicks,
  layoutGantt,
  weekOfYear,
} from './gantt';
import {
  breadcrumbFor,
  buildHierarchy,
  layoutSunburst,
  layoutTreemap,
  resolveFocus,
  type HierarchyDatum,
} from './hierarchy';
import { mixKeyed } from './keyed';
import { candleDomain, movingAverage, panCandleRange, zoomCandleRange } from './kline';
import { hitNetworkNode, prepareNetwork } from './network';
import { computeSankey, sankeyConnected, sankeyHit } from './sankey';

describe('gantt date maths and layout', () => {
  it('computes calendar day differences and adds days across month/leap boundaries', () => {
    expect(diffDays(new Date(2026, 2, 1), new Date(2026, 2, 15))).toBe(14);
    expect(diffDays(new Date(2028, 1, 28), new Date(2028, 2, 1))).toBe(2); // leap year
    const d = addDays(new Date(2026, 0, 30), 4);
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2026, 2, 3]);
    expect(weekOfYear(new Date(2026, 0, 1))).toBe(1);
    expect(weekOfYear(new Date(2026, 0, 5))).toBe(2);
  });

  it('builds Chinese time ticks for day, week and month zoom levels', () => {
    const s = new Date(2026, 2, 1);
    const e = new Date(2026, 4, 31);
    const day = ganttTimeTicks(s, e, 'day', 30);
    expect(day.top.map((t) => t.label)).toEqual(['2026年3月', '2026年4月', '2026年5月']);
    expect(day.bottom.some((t) => t.weekend)).toBe(true);
    const week = ganttTimeTicks(s, e, 'week', 14);
    expect(week.bottom[1]!.label).toMatch(/^第\d+周$/);
    const month = ganttTimeTicks(s, e, 'month', 6);
    expect(month.top.map((t) => t.label)).toEqual(['2026年']);
    expect(month.bottom.map((t) => t.label)).toEqual(['3月', '4月', '5月']);
  });

  it('lays out groups, milestones, dependencies and today line', () => {
    const layout = layoutGantt(
      [
        {
          id: 'a',
          name: '需求',
          group: '设计',
          start: '2026-03-01',
          end: '2026-03-05',
          progress: 1,
        },
        {
          id: 'b',
          name: '评审',
          group: '设计',
          start: '2026-03-06',
          milestone: true,
          dependencies: ['a'],
        },
        {
          id: 'c',
          name: '开发',
          group: '研发',
          start: '2026-03-07',
          end: '2026-03-20',
          progress: 0.5,
          dependencies: ['b'],
        },
      ],
      { zoom: 'week', today: '2026-03-10' },
    )!;
    expect(layout.groups.map((g) => g.name)).toEqual(['设计', '研发']);
    expect(layout.bars).toHaveLength(3);
    expect(layout.bars[0]!.days).toBe(5);
    expect(layout.bars[1]!.milestone).toBe(true);
    expect(layout.deps).toHaveLength(2);
    expect(layout.todayX).not.toBeNull();
    // Reverse/overlapping dependency routes cleanly around via gutter
    expect(dependencyPath(200, 20, 120, 60)).toContain('Q');
    expect(layoutGantt([])).toBeNull();
  });
});

describe('candlestick MA computation and zoom/pan maths', () => {
  it('computes exact sliding-window moving averages and propagates NaN gaps', () => {
    expect(movingAverage([10, 20, 30, 40, 50], 3)).toEqual([NaN, NaN, 20, 30, 40]);
    const withGap = movingAverage([10, 20, NaN, 40, 50, 60], 2);
    expect(withGap[1]).toBe(15);
    expect(withGap[2]).toBeNaN();
    expect(withGap[3]).toBeNaN();
    expect(withGap[4]).toBe(45);
    expect(withGap[5]).toBe(55);
  });

  it('computes visible price and volume domain including MA lines', () => {
    const candles = [
      {
        date: '1',
        label: '1',
        open: 10,
        high: 12,
        low: 9,
        close: 11,
        volume: 100,
        up: true,
        change: NaN,
        changePct: NaN,
      },
      {
        date: '2',
        label: '2',
        open: 11,
        high: 15,
        low: 10,
        close: 14,
        volume: 350,
        up: true,
        change: 3,
        changePct: 0.27,
      },
    ];
    const dom = candleDomain(candles, [[NaN, 18]], 0, 1, 0);
    expect(dom.price).toEqual([9, 18]);
    expect(dom.maxVolume).toBe(350);
  });

  it('clamps zoom and pan ranges to [0, total] and minVisible', () => {
    const zoomed = zoomCandleRange([0, 100], 100, 0.5, 0.5, 12);
    expect(zoomed[1] - zoomed[0]).toBeCloseTo(50);
    expect(zoomed[0]).toBeCloseTo(25);
    // Cannot zoom tighter than minVisible
    const tight = zoomCandleRange([40, 52], 100, 0.1, 0.5, 12);
    expect(tight[1] - tight[0]).toBeCloseTo(12);
    // Pan stays inside bounds
    expect(panCandleRange([10, 30], 100, -50)).toEqual([0, 20]);
    expect(panCandleRange([80, 100], 100, 50)).toEqual([80, 100]);
  });
});

describe('sankey data shaping, hit testing and path tracing', () => {
  const sample = {
    nodes: [
      { id: 's1', name: '来源A' },
      { id: 's2', name: '来源B' },
      { id: 'm1', name: '中转' },
      { id: 't1', name: '终点X' },
      { id: 't2', name: '终点Y' },
    ],
    links: [
      { source: 's1', target: 'm1', value: 60 },
      { source: 's2', target: 'm1', value: 40 },
      { source: 'm1', target: 't1', value: 70 },
      { source: 'm1', target: 't2', value: 30 },
      { source: 's1', target: 'missing', value: 10 }, // ignored
      { source: 's1', target: 's1', value: 10 }, // self-loop ignored
    ],
  };

  it('computes valid node/link layout and ignores invalid links', () => {
    const l = computeSankey(sample, 500, 300)!;
    expect(l.nodes).toHaveLength(5);
    expect(l.links).toHaveLength(4);
    expect(l.total).toBe(100);
    // Hit test finds node at its centre
    const n0 = l.nodes[0]!;
    expect(sankeyHit((n0.x0 + n0.x1) / 2, (n0.y0 + n0.y1) / 2, l.nodes, l.links)).toEqual({
      kind: 'node',
      index: 0,
    });
  });

  it('traces full upstream and downstream paths for a node, and endpoints for a link', () => {
    const l = computeSankey(sample, 500, 300)!;
    // Hovering s1 traces s1 -> m1 -> t1, t2 (excludes s2 -> m1)
    const fromS1 = sankeyConnected(l.links, { kind: 'node', index: 0 });
    expect([...fromS1.nodes].sort()).toEqual([0, 2, 3, 4]);
    expect(fromS1.links.size).toBe(3);
    // Hovering a single link highlights only that link and its two endpoints
    const single = sankeyConnected(l.links, { kind: 'link', index: 0 });
    expect(single.links.size).toBe(1);
    expect([...single.nodes].sort()).toEqual([0, 2]);
  });
});

describe('treemap and sunburst hierarchy shaping and drill-down', () => {
  const tree: HierarchyDatum = {
    name: '总计',
    children: [
      {
        name: '产品A',
        children: [
          { name: '子项A1', value: 60 },
          { name: '子项A2', value: 40 },
        ],
      },
      {
        name: '产品B',
        children: [
          { name: '子项B1', value: 30 },
          { name: '子项B2', value: 20 },
        ],
      },
    ],
  };

  it('resolves drill-down paths safely and generates breadcrumbs', () => {
    const root = buildHierarchy(tree);
    expect(root.value).toBe(150);
    const focused = resolveFocus(root, ['产品A']);
    expect(focused.data.name).toBe('产品A');
    expect(breadcrumbFor(focused).map((b) => b.name)).toEqual(['总计', '产品A']);
    // Non-existent path or leaf path falls back cleanly to deepest valid group
    expect(resolveFocus(root, ['不存在']).data.name).toBe('总计');
    expect(resolveFocus(root, ['产品A', '子项A1']).data.name).toBe('产品A');
  });

  it('lays out treemap and sunburst both at root and drilled down', () => {
    const tmRoot = layoutTreemap(tree, [], 400, 300)!;
    expect(tmRoot.groups).toHaveLength(2);
    expect(tmRoot.leaves).toHaveLength(4);
    expect(tmRoot.focusTotal).toBe(150);

    const tmSub = layoutTreemap(tree, ['产品A'], 400, 300)!;
    expect(tmSub.groups).toHaveLength(0);
    expect(tmSub.leaves).toHaveLength(2);
    expect(tmSub.focusTotal).toBe(100);
    expect(tmSub.leaves[0]!.share).toBeCloseTo(0.6);
    expect(tmSub.leaves[0]!.rootShare).toBeCloseTo(0.4);

    const sbRoot = layoutSunburst(tree, [], 40, 140)!;
    expect(sbRoot.arcs).toHaveLength(6);
    expect(sbRoot.rings).toBe(2);

    const sbSub = layoutSunburst(tree, ['产品B'], 40, 140)!;
    expect(sbSub.focusName).toBe('产品B');
    expect(sbSub.focusTotal).toBe(50);
    expect(sbSub.arcs).toHaveLength(2);
    expect(sbSub.arcs[0]!.a1 - sbSub.arcs[0]!.a0).toBeCloseTo(Math.PI * 2 * 0.6, 4);
  });
});

describe('network normalization, word cloud packer and keyed tween', () => {
  it('prepares network adjacency and hit-tests under zoom/pan transform', () => {
    const m = prepareNetwork(
      {
        nodes: [
          { id: 'a', name: '甲', group: '一组', weight: 20 },
          { id: 'b', name: '乙', group: '二组', weight: 10 },
        ],
        links: [{ source: 'a', target: 'b', weight: 3 }],
      },
      400,
      300,
    )!;
    expect(m.nodes).toHaveLength(2);
    expect(m.neighbors[0]!.has(1)).toBe(true);
    expect(m.nodes[0]!.radius).toBeGreaterThan(m.nodes[1]!.radius);
    const n0 = m.nodes[0]!;
    expect(hitNetworkNode(n0.x * 2 + 10, n0.y * 2 - 5, m.nodes, 10, -5, 2)).toBe(0);
    expect(hitNetworkNode(-999, -999, m.nodes, 0, 0, 1)).toBe(-1);
  });

  it('places Chinese words without overlap in chunks and keeps top gold words horizontal', () => {
    const words = Array.from({ length: 24 }, (_, i) => ({
      text: `热词${i + 1}`,
      value: 200 - i * 6,
    }));
    const stepper = createCloudLayout(words, 480, 280, {
      topGoldCount: 3,
      verticalRatio: 0.3,
      seed: 7,
    });
    let steps = 0;
    while (!stepper.step()) steps++;
    expect(steps).toBeGreaterThan(0);
    const placed = stepper.result();
    expect(placed.length).toBeGreaterThanOrEqual(20);
    // Top 3 gold words stay horizontal
    for (const w of placed.slice(0, 3)) {
      expect(w.gold).toBe(true);
      expect(w.rotate).toBe(0);
    }
    // Verify no two placed boxes overlap
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!;
        const b = placed[j]!;
        const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 0.5;
        const overlapY = Math.abs(a.y - b.y) < (a.height + b.height) / 2 - 0.5;
        expect(overlapX && overlapY).toBe(false);
      }
    }
  });

  it('interpolates staying, entering and leaving items in mixKeyed', () => {
    const from = [
      { id: 'keep', v: [0, 10], meta: 'k', a: 1 },
      { id: 'gone', v: [20, 30], meta: 'g', a: 1 },
    ];
    const to = [
      { id: 'keep', v: [10, 20], meta: 'k' },
      { id: 'new', v: [50, 60], meta: 'n' },
    ];
    const mid = mixKeyed(from, to, 0.5, {
      enter: () => [0, 0],
      exit: () => [100, 100],
    });
    expect(mid.find((m) => m.id === 'gone')!.v).toEqual([60, 65]);
    expect(mid.find((m) => m.id === 'gone')!.a).toBe(0.5);
    expect(mid.find((m) => m.id === 'keep')!.v).toEqual([5, 15]);
    expect(mid.find((m) => m.id === 'new')!.v).toEqual([25, 30]);
    expect(mid.find((m) => m.id === 'new')!.a).toBe(0.5);
  });
});
