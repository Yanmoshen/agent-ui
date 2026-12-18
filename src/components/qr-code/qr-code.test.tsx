import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QRCode } from './qr-code';
import { encodeQRCode, encodeUtf8Bytes, type QRErrorCorrectionLevel } from './qr-encoder';

function expectFinderPatternAt(modules: boolean[][], top: number, left: number) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const outerBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const innerCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const expected = outerBorder || innerCore;
      expect(modules[top + r]![left + c]).toBe(expected);
    }
  }
}

describe('QRCode encoder', () => {
  it('produces valid ISO finder patterns, separators, timing patterns, and dark module', () => {
    const qr = encodeQRCode('https://agent-ui.dev', 'M');
    expect(qr.version).toBeGreaterThanOrEqual(1);
    expect(qr.size).toBe(qr.version * 4 + 17);
    expect(qr.modules).toHaveLength(qr.size);

    // Three 7x7 finder patterns
    expectFinderPatternAt(qr.modules, 0, 0);
    expectFinderPatternAt(qr.modules, 0, qr.size - 7);
    expectFinderPatternAt(qr.modules, qr.size - 7, 0);

    // 1-module white separator adjacent to top-left finder
    for (let i = 0; i < 8; i++) {
      expect(qr.modules[7]![i]).toBe(false);
      expect(qr.modules[i]![7]).toBe(false);
    }

    // Timing patterns on row 6 and col 6 between separators
    for (let i = 8; i < qr.size - 8; i++) {
      expect(qr.modules[6]![i]).toBe(i % 2 === 0);
      expect(qr.modules[i]![6]).toBe(i % 2 === 0);
    }

    // Always-dark module at (size - 8, 8)
    expect(qr.modules[qr.size - 8]![8]).toBe(true);
  });

  it('encodes UTF-8 Chinese strings and scales version monotonically with EC level', () => {
    const text = '鎏金典藏礼盒 · 订单号 AU-2026-0412 · 上海静安';
    const bytes = encodeUtf8Bytes(text);
    expect(bytes.length).toBeGreaterThan(text.length);

    const levels: QRErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'];
    const versions = levels.map((lvl) => encodeQRCode(text, lvl).version);
    expect(versions[0]!).toBeLessThanOrEqual(versions[1]!);
    expect(versions[1]!).toBeLessThanOrEqual(versions[2]!);
    expect(versions[2]!).toBeLessThanOrEqual(versions[3]!);
  });
});

describe('QRCode component', () => {
  it('applies quietZone to SVG viewBox, supports goldFoil gradient, and fires onRefresh when expired', () => {
    const onRefresh = vi.fn();
    const { container } = render(
      <QRCode
        value="你好，烫金二维码"
        level="M"
        quietZone={6}
        goldFoil
        status="expired"
        onRefresh={onRefresh}
      />,
    );

    const svg = container.querySelector('svg.aui-qr-svg')!;
    const qr = encodeQRCode('你好，烫金二维码', 'M');
    const expectedTotal = qr.size + 12;
    expect(svg).toHaveAttribute('viewBox', `0 0 ${expectedTotal} ${expectedTotal}`);
    expect(svg.querySelector('linearGradient')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '刷新二维码' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
