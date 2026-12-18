import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';
import {
  nextAccordionFocusIndex,
  normalizeAccordionValue,
  toggleAccordionValue,
} from './accordion-state';

describe('Accordion state & keyboard navigation', () => {
  it('computes single (collapsible / non-collapsible) and multiple state transitions', () => {
    expect(normalizeAccordionValue('a')).toEqual(['a']);
    expect(normalizeAccordionValue(['a', 'b', 'a', ''])).toEqual(['a', 'b']);

    // single + collapsible=true
    expect(toggleAccordionValue([], 'a', 'single', true)).toEqual(['a']);
    expect(toggleAccordionValue(['a'], 'b', 'single', true)).toEqual(['b']);
    expect(toggleAccordionValue(['a'], 'a', 'single', true)).toEqual([]);

    // single + collapsible=false keeps the item open
    expect(toggleAccordionValue(['a'], 'a', 'single', false)).toEqual(['a']);

    // multiple toggles independently
    expect(toggleAccordionValue(['a'], 'b', 'multiple', false)).toEqual(['a', 'b']);
    expect(toggleAccordionValue(['a', 'b'], 'a', 'multiple', false)).toEqual(['b']);
  });

  it('computes roving keyboard focus skipping disabled triggers', () => {
    const disabled = new Set([1]);
    expect(nextAccordionFocusIndex(0, 4, 'ArrowDown', disabled)).toBe(2);
    expect(nextAccordionFocusIndex(2, 4, 'ArrowUp', disabled)).toBe(0);
    expect(nextAccordionFocusIndex(3, 4, 'ArrowDown', disabled)).toBe(0);
    expect(nextAccordionFocusIndex(0, 4, 'ArrowUp', disabled)).toBe(3);
    expect(nextAccordionFocusIndex(2, 4, 'Home', disabled)).toBe(0);
    expect(nextAccordionFocusIndex(0, 4, 'End', disabled)).toBe(3);
    expect(nextAccordionFocusIndex(0, 4, 'Escape', disabled)).toBeNull();
  });

  it('supports single & multiple toggling, keyboard nav, and inert collapsed panels in DOM', () => {
    const onSingle = vi.fn();
    render(
      <Accordion type="single" collapsible defaultValue="a" onValueChange={onSingle}>
        <AccordionItem value="a">
          <AccordionTrigger>第一项</AccordionTrigger>
          <AccordionContent>内容一</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b" disabled>
          <AccordionTrigger>禁用项</AccordionTrigger>
          <AccordionContent>禁用内容</AccordionContent>
        </AccordionItem>
        <AccordionItem value="c">
          <AccordionTrigger>第三项</AccordionTrigger>
          <AccordionContent>内容三</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    const t1 = screen.getByRole('button', { name: '第一项' });
    const t3 = screen.getByRole('button', { name: '第三项' });
    expect(t1).toHaveAttribute('aria-expanded', 'true');
    expect(t3).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('内容三').closest('[inert]')).not.toBeNull();

    // ArrowDown from t1 skips disabled item b and lands on t3
    t1.focus();
    fireEvent.keyDown(t1, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(t3);

    // Home jumps back to t1; End jumps to t3
    fireEvent.keyDown(t3, { key: 'Home' });
    expect(document.activeElement).toBe(t1);
    fireEvent.keyDown(t1, { key: 'End' });
    expect(document.activeElement).toBe(t3);

    // Clicking t3 switches single open value and emits 'c'
    fireEvent.click(t3);
    expect(onSingle).toHaveBeenCalledWith('c');
    expect(t3).toHaveAttribute('aria-expanded', 'true');
    expect(t1).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('内容一').closest('[inert]')).not.toBeNull();
  });

  it('allows multiple panels open simultaneously', () => {
    render(
      <Accordion
        type="multiple"
        defaultValue={['m1']}
        items={[
          { value: 'm1', title: '面板一', content: '详情一' },
          { value: 'm2', title: '面板二', content: '详情二' },
        ]}
      />,
    );
    const b1 = screen.getByRole('button', { name: '面板一' });
    const b2 = screen.getByRole('button', { name: '面板二' });
    fireEvent.click(b2);
    expect(b1).toHaveAttribute('aria-expanded', 'true');
    expect(b2).toHaveAttribute('aria-expanded', 'true');
  });
});
