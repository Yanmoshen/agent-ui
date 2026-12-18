import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Watermark } from './watermark';
import { normalizeWatermarkLines, renderWatermarkTile } from './watermark-canvas';

function mockCanvas2D() {
  const fillText = vi.fn();
  const ctx = {
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText,
    drawImage: vi.fn(),
    globalAlpha: 1,
    font: '',
    fillStyle: '',
    textAlign: 'center',
    textBaseline: 'middle',
  };
  const getCtxSpy = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const toDataUrlSpy = vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/png;base64,FAKE_WATERMARK_TILE');
  return { fillText, getCtxSpy, toDataUrlSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Watermark canvas helper', () => {
  it('normalizes single/multi-line content and renders a staggered 2x2 tile once', () => {
    expect(normalizeWatermarkLines('第一行\n 第二行 ')).toEqual(['第一行', '第二行']);
    expect(normalizeWatermarkLines(['机密', '林清和\n2026'])).toEqual(['机密', '林清和', '2026']);

    const { fillText } = mockCanvas2D();
    const tile = renderWatermarkTile({
      content: ['agent-ui', '内部文件'],
      width: 160,
      height: 70,
      rotate: -22,
      gap: [80, 60],
      opacity: 0.15,
      fontSize: 14,
      fontWeight: 500,
      fontFamily: 'sans-serif',
      color: '#5a4318',
    });

    expect(tile).toEqual({
      dataUrl: 'data:image/png;base64,FAKE_WATERMARK_TILE',
      backgroundWidth: (160 + 80) * 2,
      backgroundHeight: (70 + 60) * 2,
    });
    // 2 staggered positions × 2 lines = 4 fillText calls
    expect(fillText).toHaveBeenCalledTimes(4);
  });
});

describe('Watermark component & anti-tamper guard', () => {
  it('re-inserts watermark layer if removed and restores style if tampered', async () => {
    mockCanvas2D();
    const { container } = render(
      <Watermark content="机密文档" antiTamper>
        <p>正文内容</p>
      </Watermark>,
    );

    const root = container.querySelector('[data-slot="watermark"]')!;
    const layer = root.querySelector('[data-slot="watermark-layer"]')!;
    expect(layer).not.toBeNull();
    expect(layer.getAttribute('style')).toContain('FAKE_WATERMARK_TILE');

    // Tamper 1: hide watermark via inline style
    layer.setAttribute('style', 'display:none;opacity:0');
    await waitFor(() => {
      const current = root.querySelector('[data-slot="watermark-layer"]')!;
      expect(current.getAttribute('style')).toContain('opacity:1');
      expect(current.getAttribute('style')).toContain('display:block');
    });

    // Tamper 2: remove watermark node from DOM
    root.querySelector('[data-slot="watermark-layer"]')!.remove();
    await waitFor(() => {
      const restored = root.querySelector('[data-slot="watermark-layer"]');
      expect(restored).not.toBeNull();
      expect(restored?.getAttribute('style')).toContain('FAKE_WATERMARK_TILE');
    });
  });
});
