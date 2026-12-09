import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Em, InlineCode, Numeric, Strike, Strong, Text } from './text';

describe('Text', () => {
  it('body is a p in the default tone; small is muted', () => {
    const { rerender } = render(<Text>正文</Text>);
    const p = screen.getByText('正文');
    expect(p.tagName).toBe('P');
    expect(p).toHaveClass('text-[14px]', 'text-fg');
    rerender(
      <Text size="small" as="span" numeric>
        正文
      </Text>,
    );
    const s = screen.getByText('正文');
    expect(s.tagName).toBe('SPAN');
    expect(s).toHaveClass('text-[12px]', 'text-fg-muted', 'nums');
  });

  it('inline pieces use semantic elements', () => {
    render(
      <p>
        <Strong>a</Strong>
        <Em>b</Em>
        <Strike>c</Strike>
        <InlineCode>d</InlineCode>
        <Numeric>12,480.00</Numeric>
      </p>,
    );
    expect(screen.getByText('a').tagName).toBe('STRONG');
    expect(screen.getByText('b').tagName).toBe('EM');
    expect(screen.getByText('c').tagName).toBe('S');
    expect(screen.getByText('d').tagName).toBe('CODE');
    expect(screen.getByText('12,480.00')).toHaveClass('nums');
  });
});
