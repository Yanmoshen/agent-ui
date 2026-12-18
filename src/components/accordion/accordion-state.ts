/**
 * Pure state transitions & keyboard roving-focus helpers for `Accordion`.
 */

export type AccordionType = 'single' | 'multiple';

/** Normalizes single (`string`) or multiple (`string[]`) values to a deduplicated array. */
export function normalizeAccordionValue(value: string | readonly string[] | undefined): string[] {
  if (value == null) return [];
  if (typeof value === 'string') return value === '' ? [] : [value];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of value) {
    if (v !== '' && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

/**
 * Computes the next open item list when toggling `itemValue`.
 * - `single`: replaces open item; collapses back to `[]` only if `collapsible` is true.
 * - `multiple`: adds/removes `itemValue` independently.
 */
export function toggleAccordionValue(
  current: readonly string[],
  itemValue: string,
  type: AccordionType,
  collapsible: boolean,
): string[] {
  const isOpen = current.includes(itemValue);
  if (type === 'single') {
    if (isOpen) {
      return collapsible ? [] : [itemValue];
    }
    return [itemValue];
  }
  if (isOpen) {
    return current.filter((v) => v !== itemValue);
  }
  return [...current, itemValue];
}

/**
 * Computes the next focusable trigger index for keyboard navigation
 * (`ArrowDown`, `ArrowUp`, `Home`, `End`), skipping disabled indices.
 * Returns `null` if `key` is not a navigation key or no enabled index exists.
 */
export function nextAccordionFocusIndex(
  currentIndex: number,
  count: number,
  key: string,
  disabledIndices: ReadonlySet<number> = new Set(),
): number | null {
  if (count <= 0) return null;

  const findNext = (start: number, step: 1 | -1): number | null => {
    for (let offset = 1; offset <= count; offset++) {
      const idx = (start + step * offset + count * 2) % count;
      if (!disabledIndices.has(idx)) return idx;
    }
    return null;
  };

  if (key === 'ArrowDown') return findNext(currentIndex, 1);
  if (key === 'ArrowUp') return findNext(currentIndex, -1);
  if (key === 'Home') {
    for (let i = 0; i < count; i++) {
      if (!disabledIndices.has(i)) return i;
    }
    return null;
  }
  if (key === 'End') {
    for (let i = count - 1; i >= 0; i--) {
      if (!disabledIndices.has(i)) return i;
    }
    return null;
  }
  return null;
}
