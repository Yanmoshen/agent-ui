import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAP_CHARSETS, flapCells, flapSequence } from './flap-display';
import { morphPlan } from './morph-word';
import { curve, overshoot } from './motion';
import { numberCells, reelTravel, type NumberCell } from './number-roll';
import { ScrambleText, poolFor, resolveTimes, scrambleOrder } from './scramble-text';
import { sliceCuts } from './slice-glitch';

const show = (cells: NumberCell[]) =>
  cells.map((c) => (c.kind === 'digit' ? `${c.digit}` : c.text)).join('');
const digitsOf = (cells: NumberCell[]) =>
  cells.filter((c) => c.kind === 'digit').map((c) => [c.key, (c as { digit: number }).digit]);

describe('NumberRoll: cells and formatting', () => {
  it('splits a formatted number into reels keyed by place', () => {
    const cells = numberCells(1234.5, {
      locale: 'en-US',
      format: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    });
    expect(show(cells)).toBe('1,234.50');
    expect(digitsOf(cells)).toEqual([
      ['i3', 1],
      ['i2', 2],
      ['i1', 3],
      ['i0', 4],
      ['f0', 5],
      ['f1', 0],
    ]);
    // the separator belongs to the digit on its right, the point is its own cell
    expect(cells.map((c) => c.key)).toEqual(['i3', 'g2', 'i2', 'i1', 'i0', 'decimal0', 'f0', 'f1']);
    expect(cells.every((c) => !c.lead)).toBe(true);
  });

  it('pads to fixed digits and marks the padding (and its separators) as leading', () => {
    const cells = numberCells(42, { locale: 'en-US', digits: 6 });
    expect(show(cells)).toBe('000,042');
    expect(cells.map((c) => c.lead)).toEqual([true, true, true, true, true, false, false]);
    // the same keys for a bigger value: the reels keep turning instead of being replaced
    const more = numberCells(123456, { locale: 'en-US', digits: 6 });
    expect(more.map((c) => c.key)).toEqual(cells.map((c) => c.key));
    expect(more.every((c) => !c.lead)).toBe(true);
    // the separator shows as soon as a digit to its left is real
    expect(numberCells(1042, { locale: 'en-US', digits: 6 }).map((c) => c.lead)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('keeps currency, percent and locale digits as static cells or reels', () => {
    const yuan = numberCells(1299, {
      locale: 'zh-CN',
      format: { style: 'currency', currency: 'CNY' },
    });
    expect(show(yuan)).toBe('¥1,299.00');
    expect(yuan[0]).toMatchObject({ kind: 'sym', text: '¥' });
    const pct = numberCells(0.125, { locale: 'en-US', format: { style: 'percent' } });
    expect(show(pct)).toBe('13%');
    // Arabic-Indic digits roll as digits too
    const ar = numberCells(305, { locale: 'ar-EG' });
    expect(digitsOf(ar).map((d) => d[1])).toEqual([3, 0, 5]);
  });

  it('turns each reel the asked way', () => {
    expect(reelTravel(2, 7, 'shortest')).toBe(5);
    expect(reelTravel(2, 8, 'shortest')).toBe(-4);
    expect(reelTravel(9, 1, 'shortest')).toBe(2);
    expect(reelTravel(9, 1, 'down')).toBe(-8);
    expect(reelTravel(1, 9, 'up')).toBe(8);
    expect(reelTravel(1, 9, 'trend', -1)).toBe(-2);
    expect(reelTravel(1, 9, 'trend', 1)).toBe(8);
    expect(reelTravel(4, 4, 'up', 1, 2)).toBe(0);
    expect(reelTravel(3, 5, 'up', 1, 1)).toBe(12);
    expect(reelTravel(3, 1, 'down', 1, 2)).toBe(-22);
  });

  it('overshoots by the asked amount and ends exactly', () => {
    const f = overshoot(0.1, 0.7);
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
    expect(f(0.7)).toBeCloseTo(1.1, 5);
    expect(curve('linear')(0.3)).toBeCloseTo(0.3);
  });
});

describe('FlapDisplay: flips between characters', () => {
  const digits = Array.from(FLAP_CHARSETS.digits);
  it('walks forward through the set, wrapping round', () => {
    expect(flapSequence('3', '6', digits)).toEqual(['4', '5', '6']);
    expect(flapSequence('8', '1', digits)).toEqual(['9', ' ', '0', '1']);
    expect(flapSequence('5', '5', digits)).toEqual([]);
  });
  it('starts a character outside the set from the first flap, and drops one in', () => {
    expect(flapSequence('中', '2', digits)).toEqual([' ', '0', '1', '2']);
    expect(flapSequence('1', '中', digits)).toEqual(['中']);
  });
  it('keeps only the last flips of a long walk', () => {
    expect(flapSequence('0', '9', digits, 3)).toEqual(['7', '8', '9']);
  });
  it('pads and upper-cases the value into cells', () => {
    expect(flapCells('sha 8', 7)).toEqual(['S', 'H', 'A', ' ', '8', ' ', ' ']);
    expect(flapCells('上海', 4, 'right')).toEqual([' ', ' ', '上', '海']);
  });
});

describe('ScrambleText: resolve order', () => {
  it('ranks cells left to right, right to left, from the centre, or at random', () => {
    expect(scrambleOrder(4, 'ltr')).toEqual([0, 1, 2, 3]);
    expect(scrambleOrder(4, 'rtl')).toEqual([3, 2, 1, 0]);
    expect(scrambleOrder(5, 'center')).toEqual([3, 1, 0, 2, 4]);
    const r = scrambleOrder(8, 'random', () => 0.3);
    expect([...r].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(resolveTimes([0, 1, 2], 1000, 0.5)).toEqual([500, 750, 1000]);
  });
  it('picks a glyph pool per character', () => {
    expect(poolFor('中', 'auto')).toContain('丿');
    expect(poolFor('カ', 'auto')).toContain('ア');
    expect(poolFor('7', 'auto')).toBe('0123456789');
    expect(poolFor('，', 'auto')).toBe('');
    expect(poolFor('A', 'binary')).toBe('01');
    expect(poolFor('A', 'xyz')).toBe('xyz');
  });

  describe('with fake timers', () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: [
          'setTimeout',
          'clearTimeout',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'performance',
          'Date',
        ],
      });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const resolved = () =>
      Array.from(document.querySelectorAll('.aui-fx-scr-cell')).map((c) =>
        c.hasAttribute('data-r'),
      );

    it('resolves left to right over the duration, then completes', () => {
      const onComplete = vi.fn();
      render(
        <ScrambleText duration={900} hold={0.1} onComplete={onComplete}>
          ABCD
        </ScrambleText>,
      );
      // times: 90, 360, 630, 900 ms
      expect(resolved()).toEqual([false, false, false, false]);
      act(() => vi.advanceTimersByTime(200));
      expect(resolved()).toEqual([true, false, false, false]);
      act(() => vi.advanceTimersByTime(250));
      expect(resolved()).toEqual([true, true, false, false]);
      act(() => vi.advanceTimersByTime(250));
      expect(resolved()).toEqual([true, true, true, false]);
      expect(onComplete).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(300));
      expect(resolved()).toEqual([true, true, true, true]);
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('resolves right to left, skipping characters that never scramble', () => {
      render(
        <ScrambleText duration={600} hold={0} order="rtl">
          {'中，文'}
        </ScrambleText>,
      );
      // the comma has no pool: shown from the start
      expect(resolved()).toEqual([false, true, false]);
      act(() => vi.advanceTimersByTime(100));
      expect(resolved()).toEqual([false, true, true]);
      act(() => vi.advanceTimersByTime(600));
      expect(resolved()).toEqual([true, true, true]);
    });

    it('waits for hover, and shows the text until then', () => {
      render(
        <ScrambleText trigger="hover" duration={300} data-testid="s">
          AB
        </ScrambleText>,
      );
      expect(resolved()).toEqual([true, true]);
      fireEvent.pointerOver(screen.getByTestId('s'));
      act(() => vi.advanceTimersByTime(20));
      expect(resolved().some((r) => !r)).toBe(true);
      act(() => vi.advanceTimersByTime(400));
      expect(resolved()).toEqual([true, true]);
    });
  });
});

describe('MorphWord: which characters glide', () => {
  it('glides the common subsequence in order and the rest of the shared letters out of order', () => {
    const p = morphPlan(Array.from('LISTEN'), Array.from('SILENT'));
    expect(p.removed).toEqual([]);
    expect(p.added).toEqual([]);
    expect(p.moves).toHaveLength(6);
    for (const [a, b] of p.moves) expect('LISTEN'[a]).toBe('SILENT'[b]);
  });
  it('dissolves what leaves and condenses what arrives (Chinese too)', () => {
    const p = morphPlan(Array.from('春风十里'), Array.from('十里春雨'));
    expect(p.moves).toEqual([
      [2, 0],
      [3, 1],
      [0, 2],
    ]);
    expect(p.removed).toEqual([1]);
    expect(p.added).toEqual([3]);
  });
});

describe('SliceGlitch cuts', () => {
  it('cuts the height into increasing bands', () => {
    const cuts = sliceCuts(5);
    expect(cuts).toHaveLength(4);
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
    expect(cuts[0]!).toBeGreaterThan(0);
    expect(cuts[3]!).toBeLessThan(1);
    expect(sliceCuts(1)).toHaveLength(1);
  });
});
