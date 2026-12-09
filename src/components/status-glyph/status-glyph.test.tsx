import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { StatusGlyph, statusGlyphLabels, statusGlyphStatuses } from './status-glyph';

/** Every `url(#id)` reference inside an element. */
const refsIn = (el: Element) =>
  Array.from(el.querySelectorAll('*')).flatMap((node) =>
    Array.from(node.attributes)
      .map((a) => /url\(#([^)]+)\)/.exec(a.value)?.[1])
      .filter((v): v is string => Boolean(v)),
  );
const idsIn = (el: Element) => Array.from(el.querySelectorAll('[id]')).map((n) => n.id);

describe('StatusGlyph', () => {
  it.each(statusGlyphStatuses)('%s renders an svg with its default accessible name', (status) => {
    const { container } = render(<StatusGlyph status={status} />);
    const glyph = screen.getByRole('img', { name: statusGlyphLabels[status] });
    expect(glyph).toHaveAttribute('data-status', status);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.querySelectorAll('path, ellipse, circle, rect').length).toBeGreaterThan(3);
    // every gradient / clip / mask it points at exists inside the same svg
    const ids = idsIn(svg!);
    for (const ref of refsIn(svg!)) expect(ids).toContain(ref);
  });

  it('shows no visible text', () => {
    const { container } = render(<StatusGlyph status="error" />);
    expect(container.textContent).toBe('');
  });

  it('accepts a custom accessible name, which the tooltip also uses', () => {
    render(<StatusGlyph status="error" label="同步失败" />);
    const glyph = screen.getByRole('img', { name: '同步失败' });
    expect(glyph).toHaveAttribute('data-tooltip', '同步失败');
  });

  it('tooltip is on by default and can be turned off', () => {
    const { rerender } = render(<StatusGlyph status="info" />);
    expect(screen.getByRole('img')).toHaveAttribute('data-tooltip', 'Info');
    rerender(<StatusGlyph status="info" tooltip={false} />);
    expect(screen.getByRole('img')).not.toHaveAttribute('data-tooltip');
    expect(screen.getByRole('img', { name: 'Info' })).toBeInTheDocument();
  });

  it.each(['running', 'queued', 'error', 'warning', 'info', 'featured'] as const)(
    '%s hides the fine details below 32px',
    (status) => {
      const { container, rerender } = render(<StatusGlyph status={status} size={20} />);
      expect(container.querySelectorAll('[data-fine]')).toHaveLength(0);
      expect(screen.getByRole('img')).toHaveAttribute('data-size', 'sm');
      rerender(<StatusGlyph status={status} size={31} />);
      expect(container.querySelectorAll('[data-fine]')).toHaveLength(0);
      rerender(<StatusGlyph status={status} size={32} />);
      expect(container.querySelectorAll('[data-fine]').length).toBeGreaterThan(0);
      expect(screen.getByRole('img')).toHaveAttribute('data-size', 'md');
    },
  );

  it('sizes the glyph in px, 20 by default', () => {
    const { container, rerender } = render(<StatusGlyph status="success" />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '20');
    rerender(<StatusGlyph status="success" size={84} />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '84');
    expect(screen.getByRole('img')).toHaveStyle({ width: '84px', height: '84px' });
  });

  it('gives each instance its own svg ids', () => {
    const { container } = render(
      <>
        <StatusGlyph status="running" size={56} />
        <StatusGlyph status="running" size={56} />
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll('svg'));
    const idsA = idsIn(a!);
    const idsB = idsIn(b!);
    expect(idsA.length).toBeGreaterThan(0);
    expect(idsA.filter((id) => idsB.includes(id))).toEqual([]);
    for (const ref of refsIn(a!)) expect(idsA).toContain(ref);
    for (const ref of refsIn(b!)) expect(idsB).toContain(ref);
    expect(new Set(idsIn(container)).size).toBe(idsIn(container).length);
  });

  it('forwards ref, className and extra props', () => {
    const ref = React.createRef<HTMLSpanElement>();
    render(<StatusGlyph ref={ref} status="draft" className="ml-2" data-testid="g" />);
    expect(ref.current).toBe(screen.getByTestId('g'));
    expect(ref.current).toHaveClass('aui-glyph', 'ml-2');
  });
});
