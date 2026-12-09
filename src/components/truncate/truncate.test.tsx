import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { splitMiddle, Truncate } from './truncate';

/* jsdom has no layout: pretend the clamped text overflows (scroll 120 > client 48). */
const restore: (() => void)[] = [];
const fake = (prop: string, get: (this: HTMLElement) => number) => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
  Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get });
  restore.push(() => original && Object.defineProperty(HTMLElement.prototype, prop, original));
};
beforeAll(() => {
  fake('scrollHeight', function () {
    return this.classList.contains('aui-truncate') ? 120 : 0;
  });
  fake('clientHeight', function () {
    return this.classList.contains('aui-truncate') && this.hasAttribute('data-clamped') ? 48 : 120;
  });
  fake('offsetHeight', function () {
    return this.classList.contains('aui-truncate') && this.hasAttribute('data-clamped') ? 48 : 120;
  });
});
afterAll(() => restore.forEach((r) => r()));

describe('Truncate', () => {
  it('clamps, then the toggle expands and collapses (after the height transition)', async () => {
    const user = userEvent.setup();
    render(
      <Truncate
        lines={2}
        expandable
        expandLabel="展开"
        collapseLabel="收起"
        style={{ lineHeight: '24px' }}
      >
        很长的一段文字
      </Truncate>,
    );
    const text = screen.getByText('很长的一段文字');
    expect(text).toHaveAttribute('data-clamped');
    expect(text).toHaveStyle({ '--aui-lines': '2' });

    const toggle = screen.getByRole('button', { name: '展开' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', text.id);

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('收起');
    expect(text).not.toHaveAttribute('data-clamped');
    expect(text.style.height).toBe('120px'); // animating to the full height
    act(() => {
      fireEvent.transitionEnd(text, { propertyName: 'height' });
    });
    expect(text.style.height).toBe('');

    await user.click(toggle);
    expect(toggle).toHaveAccessibleName('展开');
    // still unclamped while the height shrinks, so the ellipsis does not jump in early
    expect(text).not.toHaveAttribute('data-clamped');
    act(() => {
      fireEvent.transitionEnd(text, { propertyName: 'height' });
    });
    expect(text).toHaveAttribute('data-clamped');
  });

  it('uses English labels by default', () => {
    render(<Truncate expandable>x</Truncate>);
    expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();
  });

  it('middle mode keeps the file name and gives screen readers the full path', () => {
    const path = 'D:\\agent-ui\\src\\parts\\bottle.tsx';
    expect(splitMiddle(path)).toEqual(['D:\\agent-ui\\src\\parts\\', 'bottle.tsx']);
    expect(splitMiddle('abcdefghij', 3)).toEqual(['abcdefg', 'hij']);
    const { container } = render(<Truncate mode="middle">{path}</Truncate>);
    const visible = container.querySelectorAll('[aria-hidden="true"]');
    expect(visible[1]).toHaveTextContent('bottle.tsx');
    expect(container.querySelector('.sr-only')).toHaveTextContent(path);
    expect(container.querySelector('.aui-mid-tip')).toHaveTextContent(path);
  });
});
