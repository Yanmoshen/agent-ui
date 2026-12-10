import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HStack, Stack } from './stack';

describe('Stack', () => {
  it('maps direction, align, justify, wrap and gap to its styles', () => {
    render(
      <Stack data-testid="s" direction="row" align="center" justify="between" wrap gap={20}>
        <span>A</span>
        <span>B</span>
      </Stack>,
    );
    const s = screen.getByTestId('s');
    expect(s).toHaveClass('aui-stack');
    expect(s).toHaveAttribute('data-direction', 'row');
    expect(s).toHaveAttribute('data-align', 'center');
    expect(s).toHaveAttribute('data-justify', 'between');
    expect(s).toHaveAttribute('data-wrap');
    expect(s.style.getPropertyValue('--aui-stack-gap')).toBe('20px');
  });

  it('takes gap tokens and CSS lengths', () => {
    const { rerender } = render(<Stack data-testid="s" gap="lg" />);
    expect(screen.getByTestId('s').style.getPropertyValue('--aui-stack-gap')).toBe(
      'var(--aui-space-lg)',
    );
    rerender(<Stack data-testid="s" gap="1.5rem" />);
    expect(screen.getByTestId('s').style.getPropertyValue('--aui-stack-gap')).toBe('1.5rem');
  });

  it('puts a hairline between items, or your own node', () => {
    const { rerender } = render(
      <Stack divider>
        <span>A</span>
        <span>B</span>
        <span>C</span>
      </Stack>,
    );
    expect(screen.getAllByRole('separator')).toHaveLength(2);
    expect(screen.getAllByRole('separator')[0]).toHaveAttribute('aria-orientation', 'horizontal');
    rerender(
      <Stack divider={<em>·</em>}>
        <span>A</span>
        <span>B</span>
      </Stack>,
    );
    expect(screen.queryAllByRole('separator')).toHaveLength(0);
    expect(screen.getAllByText('·')).toHaveLength(1);
  });

  it('renders the element given in `as`; HStack is a centered row', () => {
    render(
      <>
        <Stack as="ul" data-testid="list" divider>
          <li>A</li>
          <li>B</li>
        </Stack>
        <HStack data-testid="h" />
      </>,
    );
    const list = screen.getByTestId('list');
    expect(list.tagName).toBe('UL');
    expect(list.querySelector('.aui-stack-div')?.tagName).toBe('LI');
    expect(screen.getByTestId('h')).toHaveAttribute('data-direction', 'row');
    expect(screen.getByTestId('h')).toHaveAttribute('data-align', 'center');
  });
});
