import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fabActionOffsets, FloatingActionButton } from './floating-action-button';

const actions = [
  { label: '新建文档', icon: <i /> },
  { label: '新建表格', icon: <i /> },
  { label: '上传图片', icon: <i /> },
];

describe('FloatingActionButton', () => {
  it('opens on click and closes with Esc, returning focus', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <FloatingActionButton
        label="新建"
        actions={[{ ...actions[0]!, onSelect }, ...actions.slice(1)]}
      />,
    );
    const fab = screen.getByRole('button', { name: '新建' });
    const wrap = fab.parentElement!;
    expect(fab).toHaveAttribute('aria-expanded', 'false');
    expect(wrap).toHaveAttribute('data-state', 'closed');

    await user.click(fab);
    expect(fab).toHaveAttribute('aria-expanded', 'true');
    expect(wrap).toHaveAttribute('data-state', 'open');

    screen.getByRole('button', { name: '新建表格' }).focus();
    await user.keyboard('{Escape}');
    expect(wrap).toHaveAttribute('data-state', 'closed');
    expect(fab).toHaveFocus();

    await user.click(fab);
    await user.click(screen.getByRole('button', { name: '新建文档' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(wrap).toHaveAttribute('data-state', 'closed');
  });

  it('closes on an outside click', async () => {
    const user = userEvent.setup();
    render(
      <>
        <p>outside</p>
        <FloatingActionButton label="新建" actions={actions} defaultOpen />
      </>,
    );
    const fab = screen.getByRole('button', { name: '新建' });
    expect(fab).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByText('outside'));
    expect(fab).toHaveAttribute('aria-expanded', 'false');
  });

  it('places three actions up, diagonal and left on a 74px arc, apart from each other', () => {
    const [up, diag, left] = fabActionOffsets(3);
    expect(up).toEqual({ x: 0, y: -74 });
    expect(diag!.x).toBeCloseTo(-52.3, 0);
    expect(diag!.y).toBeCloseTo(-52.3, 0);
    expect(left).toEqual({ x: -74, y: -0 });
    // 40px actions: centres must be > 40px apart; and > 46px (26 + 20) from the FAB centre
    for (const n of [2, 3, 4, 5]) {
      const pts = fabActionOffsets(n);
      for (let i = 1; i < pts.length; i++) {
        const d = Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
        expect(d).toBeGreaterThan(52);
      }
      for (const p of pts) expect(Math.hypot(p.x, p.y)).toBeGreaterThan(73.5);
    }
  });

  it('is a plain button without actions', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<FloatingActionButton label="写邮件" onClick={onClick} />);
    const fab = screen.getByRole('button', { name: '写邮件' });
    expect(fab).not.toHaveAttribute('aria-expanded');
    await user.click(fab);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
