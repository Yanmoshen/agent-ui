/*
 * Chart palette (direction B of the phase 5 style sample): gold first, then muted
 * companions (deep teal, wine, slate blue, sand) and two more muted tones in the same
 * spirit (plum, sage). The CSS variables `--aui-chart-1` … `--aui-chart-7` carry the light
 * values and switch to the dark ones under `.dark` / `[data-theme="dark"]` (charts.css);
 * series use the variables, so a chart follows the theme without re-rendering.
 */

export const CHART_PALETTE = {
  light: ['#C99426', '#2F6F6A', '#8C3B3B', '#4A5A73', '#B8A58A', '#6E5A7E', '#6F7F4A'],
  dark: ['#E8BC55', '#5FA39C', '#C46A6A', '#7D8FAD', '#CDBB9E', '#A892BF', '#A6B57A'],
} as const;

export const PALETTE_SIZE = CHART_PALETTE.light.length;

/** The CSS colour of series `i` (cycles after seven). */
export const seriesColor = (i: number) => `var(--aui-chart-${(i % PALETTE_SIZE) + 1})`;
