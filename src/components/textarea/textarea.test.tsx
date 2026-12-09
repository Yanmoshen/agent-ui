import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Textarea } from './textarea';

/*
 * jsdom does no layout, so fake just enough of it: every line is 20px, every
 * `\n` starts a new line, the textarea has 9px vertical padding and no border.
 */
const LINE = 20;
const PAD = 9;
const style: React.CSSProperties = {
  lineHeight: `${LINE}px`,
  paddingTop: `${PAD}px`,
  paddingBottom: `${PAD}px`,
};
const isMirror = (el: Element) => el.hasAttribute('data-aui-textarea-mirror');
const restore: (() => void)[] = [];
const fake = (proto: object, prop: string, get: (this: HTMLElement) => number) => {
  const original = Object.getOwnPropertyDescriptor(proto, prop);
  Object.defineProperty(proto, prop, { configurable: true, get });
  restore.push(() => original && Object.defineProperty(proto, prop, original));
};

beforeAll(() => {
  fake(HTMLElement.prototype, 'offsetHeight', function () {
    if (!isMirror(this)) return 0;
    const lines = (this.textContent ?? '').split('\n').length;
    return lines * LINE + 2 * PAD;
  });
  fake(HTMLElement.prototype, 'offsetTop', function () {
    const mirror = this.parentElement;
    if (!mirror || !isMirror(mirror)) return 0;
    const before = (mirror.textContent ?? '').split('\n').length - 1;
    return PAD + before * LINE;
  });
  fake(HTMLElement.prototype, 'clientHeight', function () {
    return this.tagName === 'TEXTAREA' ? parseFloat(this.style.height) || 0 : 0;
  });
});
afterAll(() => restore.forEach((r) => r()));

const heightOf = (el: HTMLElement) => parseFloat(el.style.height);
const rowsTall = (n: number) => n * LINE + 2 * PAD;
const lines = (n: number) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n');

describe('Textarea', () => {
  it('renders a multi-line textbox that accepts Enter', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Prompt" />);
    const box = screen.getByRole('textbox', { name: 'Prompt' });
    expect(box.tagName).toBe('TEXTAREA');
    await user.type(box, 'line 1{Enter}line 2');
    expect(box).toHaveValue('line 1\nline 2');
  });

  it('grows between minRows (3) and maxRows (8), then scrolls', () => {
    render(<Textarea aria-label="p" style={style} />);
    const box = screen.getByRole('textbox');
    expect(heightOf(box)).toBe(rowsTall(3));
    expect(box.style.overflowY).toBe('hidden');

    fireEvent.input(box, { target: { value: lines(5) } });
    expect(heightOf(box)).toBe(rowsTall(5));
    expect(box.style.overflowY).toBe('hidden');

    fireEvent.input(box, { target: { value: lines(8) } });
    expect(heightOf(box)).toBe(rowsTall(8));
    expect(box.style.overflowY).toBe('hidden');

    fireEvent.input(box, { target: { value: lines(14) } });
    expect(heightOf(box)).toBe(rowsTall(8));
    expect(box.style.overflowY).toBe('auto');

    fireEvent.input(box, { target: { value: '' } });
    expect(heightOf(box)).toBe(rowsTall(3));
    expect(box.style.overflowY).toBe('hidden');
  });

  it('honours custom limits, and maps rows to minRows', () => {
    const { rerender } = render(
      <Textarea aria-label="p" style={style} minRows={1} maxRows={4} defaultValue={lines(6)} />,
    );
    const box = screen.getByRole('textbox');
    expect(heightOf(box)).toBe(rowsTall(4));
    expect(box.style.overflowY).toBe('auto');
    rerender(<Textarea aria-label="p" style={style} minRows={2} maxRows={12} />);
    expect(heightOf(box)).toBe(rowsTall(6));
    expect(box.style.overflowY).toBe('hidden');

    rerender(<Textarea aria-label="q" style={style} rows={5} key="rows" />);
    expect(heightOf(screen.getByRole('textbox'))).toBe(rowsTall(5));
  });

  it('resizes when a controlled value is set or cleared programmatically', () => {
    function Controlled() {
      const [value, setValue] = React.useState('');
      return (
        <>
          <Textarea aria-label="p" style={style} value={value} onChange={() => {}} />
          <button onClick={() => setValue(lines(6))}>fill</button>
          <button onClick={() => setValue('')}>clear</button>
        </>
      );
    }
    render(<Controlled />);
    const box = screen.getByRole('textbox');
    fireEvent.click(screen.getByText('fill'));
    expect(heightOf(box)).toBe(rowsTall(6));
    fireEvent.click(screen.getByText('clear'));
    expect(heightOf(box)).toBe(rowsTall(3));
  });

  it('turns spellcheck off by default; callers can turn it back on', () => {
    const { rerender } = render(<Textarea aria-label="p" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('spellcheck', 'false');
    rerender(<Textarea aria-label="p" spellCheck />);
    expect(screen.getByRole('textbox')).toHaveAttribute('spellcheck', 'true');
  });

  it('Enter shows a decorative return mark on the new line, replacing the previous one', async () => {
    const user = userEvent.setup();
    const { container } = render(<Textarea aria-label="p" style={style} />);
    const box = screen.getByRole('textbox');
    await user.type(box, 'one{Enter}');
    const mark = await waitFor(() => {
      const el = container.querySelector<HTMLElement>('[data-slot="textarea-return"]');
      expect(el).not.toBeNull();
      return el!;
    });
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveClass('aui-textarea-ret');
    // caret on row 1 (0-based): 9px padding + 20px, centred on the 20px line
    expect(parseFloat(mark.style.top)).toBeCloseTo(PAD + LINE + (LINE - 15) / 2);
    expect(mark.querySelector('linearGradient')?.id).toMatch(/^aui-ret/);

    await user.type(box, 'two{Enter}');
    await waitFor(() => {
      const marks = container.querySelectorAll<HTMLElement>('[data-slot="textarea-return"]');
      expect(marks).toHaveLength(1);
      expect(parseFloat(marks[0]!.style.top)).toBeCloseTo(PAD + 2 * LINE + (LINE - 15) / 2);
    });

    act(() => {
      fireEvent.animationEnd(container.querySelector('[data-slot="textarea-return"]')!);
    });
    expect(container.querySelector('[data-slot="textarea-return"]')).toBeNull();
  });

  it('typing without Enter shows no mark', async () => {
    const user = userEvent.setup();
    const { container } = render(<Textarea aria-label="p" style={style} />);
    await user.type(screen.getByRole('textbox'), 'abc');
    await new Promise((r) => requestAnimationFrame(r));
    expect(container.querySelector('[data-slot="textarea-return"]')).toBeNull();
  });

  it('forwards ref to the textarea and lets className override defaults', () => {
    const ref = React.createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="p" className="resize-y" />);
    expect(ref.current).toBe(screen.getByRole('textbox'));
    expect(ref.current).toHaveClass('resize-y');
    expect(ref.current).not.toHaveClass('resize-none');
  });

  it('supports disabled and invalid', () => {
    render(<Textarea aria-label="p" disabled aria-invalid />);
    const box = screen.getByRole('textbox');
    expect(box).toBeDisabled();
    expect(box).toBeInvalid();
  });
});
