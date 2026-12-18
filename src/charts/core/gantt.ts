/*
 * Gantt chart maths and layout: calendar-day arithmetic (DST-safe), Chinese time-axis ticks
 * for day / week / month zoom levels, group flattening, task bar geometry, dependency arrow
 * paths and hit testing.
 */
import { toDay } from './calendar';
import { seriesColor } from './theme';

export type GanttZoom = 'day' | 'week' | 'month';

export interface GanttTask {
  id: string;
  name: string;
  start: Date | string | number;
  /** End date (inclusive). Defaults to `start` (useful for milestones). */
  end?: Date | string | number;
  /** Completion ratio 0–1 (drawn in gold foil when `foil` is on). */
  progress?: number;
  /** Optional group name (tasks sharing a group are placed under a shaded header). */
  group?: string;
  /** Predecessor task IDs drawn as curved dependency arrows. */
  dependencies?: readonly string[];
  /** Draw as a diamond milestone instead of a bar. */
  milestone?: boolean;
  /** Custom bar colour. */
  color?: string;
  /** Extra note shown in the tooltip. */
  note?: string;
}

export interface GanttTick {
  x: number;
  width: number;
  label: string;
  date: Date;
  weekend?: boolean;
}

export interface GanttRow {
  kind: 'group' | 'task';
  id: string;
  label: string;
  y: number;
  height: number;
  color: string;
  /** Index into `bars` when `kind === 'task'`. */
  taskIndex: number;
  groupIndex: number;
}

export interface GanttBar {
  id: string;
  name: string;
  group: string;
  groupIndex: number;
  color: string;
  start: Date;
  end: Date;
  days: number;
  progress: number;
  milestone: boolean;
  dependencies: readonly string[];
  note?: string;
  /** Timeline-space coordinates. */
  x: number;
  width: number;
  y: number;
  barY: number;
  barHeight: number;
  rowHeight: number;
}

export interface GanttDep {
  id: string;
  fromIndex: number;
  toIndex: number;
  fromId: string;
  toId: string;
  path: string;
  arrowX: number;
  arrowY: number;
}

export interface GanttLayoutOptions {
  zoom?: GanttZoom;
  dayWidth?: number;
  minTimelineWidth?: number;
  rowHeight?: number;
  groupHeaderHeight?: number;
  barHeight?: number;
  today?: Date | string | number | boolean;
  padDays?: number;
}

export interface GanttLayout {
  start: Date;
  end: Date;
  totalDays: number;
  dayWidth: number;
  timelineWidth: number;
  contentHeight: number;
  rows: GanttRow[];
  bars: GanttBar[];
  deps: GanttDep[];
  groups: { name: string; color: string; count: number }[];
  topTicks: GanttTick[];
  bottomTicks: GanttTick[];
  todayDate: Date | null;
  todayX: number | null;
}

const MS_DAY = 86_400_000;

/** Local calendar day difference (b - a), immune to daylight saving transitions. */
export function diffDays(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / MS_DAY);
}

/** Local date shifted by `days` calendar days. */
export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** ISO-like Monday-based week number within the year (1–53). */
export function weekOfYear(d: Date): number {
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const offset = (jan1.getDay() + 6) % 7;
  return Math.floor((diffDays(jan1, d) + offset) / 7) + 1;
}

/** Default pixels per day for each zoom level. */
export const GANTT_DAY_WIDTH: Record<GanttZoom, number> = {
  day: 32,
  week: 14,
  month: 5.5,
};

/** Chinese two-tier time axis ticks for `day`, `week` or `month` zoom. */
export function ganttTimeTicks(
  start: Date,
  end: Date,
  zoom: GanttZoom,
  dayWidth: number,
): { top: GanttTick[]; bottom: GanttTick[] } {
  const totalDays = Math.max(1, diffDays(start, end) + 1);
  const fullW = totalDays * dayWidth;
  const top: GanttTick[] = [];
  const bottom: GanttTick[] = [];

  if (zoom === 'month') {
    // Top tier: years; bottom tier: months
    let cur = new Date(start.getFullYear(), 0, 1);
    while (cur <= end) {
      const next = new Date(cur.getFullYear() + 1, 0, 1);
      const x0 = Math.max(0, diffDays(start, cur) * dayWidth);
      const x1 = Math.min(fullW, diffDays(start, next) * dayWidth);
      if (x1 > x0) top.push({ x: x0, width: x1 - x0, label: `${cur.getFullYear()}年`, date: cur });
      cur = next;
    }
    let m = new Date(start.getFullYear(), start.getMonth(), 1);
    while (m <= end) {
      const next = new Date(m.getFullYear(), m.getMonth() + 1, 1);
      const x0 = Math.max(0, diffDays(start, m) * dayWidth);
      const x1 = Math.min(fullW, diffDays(start, next) * dayWidth);
      if (x1 > x0) {
        bottom.push({ x: x0, width: x1 - x0, label: `${m.getMonth() + 1}月`, date: m });
      }
      m = next;
    }
    return { top, bottom };
  }

  // Top tier: months (YYYY年M月)
  let m = new Date(start.getFullYear(), start.getMonth(), 1);
  while (m <= end) {
    const next = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    const x0 = Math.max(0, diffDays(start, m) * dayWidth);
    const x1 = Math.min(fullW, diffDays(start, next) * dayWidth);
    if (x1 > x0) {
      top.push({
        x: x0,
        width: x1 - x0,
        label: `${m.getFullYear()}年${m.getMonth() + 1}月`,
        date: m,
      });
    }
    m = next;
  }

  if (zoom === 'day') {
    const step = dayWidth >= 24 ? 1 : dayWidth >= 14 ? 2 : 3;
    for (let i = 0; i < totalDays; i++) {
      const d = addDays(start, i);
      const wd = d.getDay();
      const label =
        i % step === 0 ? (d.getDate() === 1 ? `${d.getMonth() + 1}月1日` : `${d.getDate()}日`) : '';
      bottom.push({
        x: i * dayWidth,
        width: dayWidth,
        label,
        date: d,
        weekend: wd === 0 || wd === 6,
      });
    }
    return { top, bottom };
  }

  // zoom === 'week': align bottom ticks to Mondays
  const lead = (start.getDay() + 6) % 7;
  let w = addDays(start, -lead);
  while (w <= end) {
    const next = addDays(w, 7);
    const x0 = Math.max(0, diffDays(start, w) * dayWidth);
    const x1 = Math.min(fullW, diffDays(start, next) * dayWidth);
    if (x1 > x0) {
      const label = x1 - x0 >= 38 ? `第${weekOfYear(w)}周` : `${w.getMonth() + 1}/${w.getDate()}`;
      bottom.push({ x: x0, width: x1 - x0, label, date: w });
    }
    w = next;
  }
  return { top, bottom };
}

/** Smooth cubic/rounded connector path from predecessor bar end to successor bar start. */
export function dependencyPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  rowHeight = 34,
): string {
  const gap = 10;
  const endX = toX - 2;
  if (endX >= fromX + gap * 1.4) {
    const midX = (fromX + endX) / 2;
    return `M${r1(fromX)} ${r1(fromY)}C${r1(midX)} ${r1(fromY)} ${r1(midX)} ${r1(toY)} ${r1(endX)} ${r1(toY)}`;
  }
  // Predecessor ends near or after successor starts: route cleanly around via mid-row gutter
  const dir = toY >= fromY ? 1 : -1;
  const gutterY =
    fromY + dir * Math.min(rowHeight * 0.5, Math.abs(toY - fromY) * 0.5 || rowHeight * 0.48);
  const r = 5;
  const xOut = fromX + gap;
  const xIn = endX - gap;
  return [
    `M${r1(fromX)} ${r1(fromY)}`,
    `H${r1(xOut - r)}`,
    `Q${r1(xOut)} ${r1(fromY)} ${r1(xOut)} ${r1(fromY + dir * r)}`,
    `V${r1(gutterY - dir * r)}`,
    `Q${r1(xOut)} ${r1(gutterY)} ${r1(xOut - r)} ${r1(gutterY)}`,
    `H${r1(xIn + r)}`,
    `Q${r1(xIn)} ${r1(gutterY)} ${r1(xIn)} ${r1(gutterY + dir * r)}`,
    `V${r1(toY - dir * r)}`,
    `Q${r1(xIn)} ${r1(toY)} ${r1(xIn + r)} ${r1(toY)}`,
    `H${r1(endX)}`,
  ].join('');
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Computes the complete Gantt layout (rows, bars, dependencies, ticks and today marker). */
export function layoutGantt(
  tasks: readonly GanttTask[],
  opts: GanttLayoutOptions = {},
): GanttLayout | null {
  const {
    zoom = 'week',
    minTimelineWidth = 420,
    rowHeight = 34,
    groupHeaderHeight = 26,
    barHeight = 18,
    today = true,
  } = opts;

  // Parse and validate dates
  const parsed: {
    task: GanttTask;
    start: Date;
    end: Date;
    milestone: boolean;
  }[] = [];
  for (const t of tasks) {
    const s = toDay(t.start);
    if (!s) continue;
    const rawEnd = t.end !== undefined ? toDay(t.end) : s;
    const e = rawEnd && rawEnd >= s ? rawEnd : s;
    const milestone = !!t.milestone;
    parsed.push({ task: t, start: s, end: milestone ? s : e, milestone });
  }
  if (parsed.length === 0) return null;

  // Today marker
  let todayDate: Date | null = null;
  if (today === true) {
    const now = new Date();
    todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (today !== false && today !== undefined) {
    todayDate = toDay(today);
  }

  // Timeline bounds with subtle breathing room
  let minD = parsed[0]!.start;
  let maxD = parsed[0]!.end;
  for (const p of parsed) {
    if (p.start < minD) minD = p.start;
    if (p.end > maxD) maxD = p.end;
  }
  const padDays = opts.padDays ?? (zoom === 'day' ? 2 : zoom === 'week' ? 4 : 10);
  const start = addDays(minD, -padDays);
  const end = addDays(maxD, padDays + 2);
  const totalDays = Math.max(1, diffDays(start, end) + 1);
  const baseDayW = opts.dayWidth ?? GANTT_DAY_WIDTH[zoom];
  const dayWidth = Math.max(baseDayW, minTimelineWidth / totalDays);
  const timelineWidth = Math.ceil(totalDays * dayWidth);

  // Preserve group order (tasks without a group stay ungrouped when no groups exist)
  const hasGroups = parsed.some((p) => !!p.task.group);
  const groupOrder: string[] = [];
  const byGroup = new Map<string, typeof parsed>();
  for (const p of parsed) {
    const g = hasGroups ? p.task.group || '其他' : '';
    if (!byGroup.has(g)) {
      byGroup.set(g, []);
      groupOrder.push(g);
    }
    byGroup.get(g)!.push(p);
  }

  const rows: GanttRow[] = [];
  const bars: GanttBar[] = [];
  const groups: { name: string; color: string; count: number }[] = [];
  let y = 0;

  groupOrder.forEach((gName, gi) => {
    const items = byGroup.get(gName)!;
    // Palette: start groups on muted companions when gold is reserved for progress, or cycle from 1
    const gColor = seriesColor(gi + 1);
    if (hasGroups) {
      groups.push({ name: gName, color: gColor, count: items.length });
      rows.push({
        kind: 'group',
        id: `__group_${gi}`,
        label: gName,
        y,
        height: groupHeaderHeight,
        color: gColor,
        taskIndex: -1,
        groupIndex: gi,
      });
      y += groupHeaderHeight;
    }
    for (const item of items) {
      const taskIndex = bars.length;
      const color = item.task.color ?? (hasGroups ? gColor : seriesColor(taskIndex + 1));
      const x = diffDays(start, item.start) * dayWidth;
      const days = item.milestone ? 0 : diffDays(item.start, item.end) + 1;
      const width = item.milestone ? 0 : Math.max(6, days * dayWidth);
      const progress = Math.max(0, Math.min(1, item.task.progress ?? 0));
      const barY = y + (rowHeight - barHeight) / 2;
      bars.push({
        id: item.task.id,
        name: item.task.name,
        group: gName,
        groupIndex: gi,
        color,
        start: item.start,
        end: item.end,
        days,
        progress,
        milestone: item.milestone,
        dependencies: item.task.dependencies ?? [],
        note: item.task.note,
        x,
        width,
        y,
        barY,
        barHeight,
        rowHeight,
      });
      rows.push({
        kind: 'task',
        id: item.task.id,
        label: item.task.name,
        y,
        height: rowHeight,
        color,
        taskIndex,
        groupIndex: gi,
      });
      y += rowHeight;
    }
  });

  // Dependency paths
  const byId = new Map<string, number>();
  bars.forEach((b, i) => byId.set(b.id, i));
  const deps: GanttDep[] = [];
  bars.forEach((to, toIndex) => {
    for (const depId of to.dependencies) {
      const fromIndex = byId.get(depId);
      if (fromIndex === undefined || fromIndex === toIndex) continue;
      const from = bars[fromIndex]!;
      const fromX = from.milestone ? from.x + 8 : from.x + from.width;
      const fromY = from.barY + from.barHeight / 2;
      const toX = to.milestone ? to.x - 8 : to.x;
      const toY = to.barY + to.barHeight / 2;
      deps.push({
        id: `${from.id}->${to.id}`,
        fromIndex,
        toIndex,
        fromId: from.id,
        toId: to.id,
        path: dependencyPath(fromX, fromY, toX, toY, rowHeight),
        arrowX: toX,
        arrowY: toY,
      });
    }
  });

  const { top: topTicks, bottom: bottomTicks } = ganttTimeTicks(start, end, zoom, dayWidth);
  let todayX: number | null = null;
  if (todayDate) {
    const td = diffDays(start, todayDate);
    if (td >= 0 && td <= totalDays) todayX = (td + 0.5) * dayWidth;
  }

  return {
    start,
    end,
    totalDays,
    dayWidth,
    timelineWidth,
    contentHeight: Math.max(rowHeight, y),
    rows,
    bars,
    deps,
    groups,
    topTicks,
    bottomTicks,
    todayDate,
    todayX,
  };
}
