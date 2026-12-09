import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Eyebrow, Heading } from './heading';

describe('Heading', () => {
  it('renders the level as the element, or keeps the look with `as`', () => {
    const { rerender } = render(<Heading level={1}>标题</Heading>);
    expect(screen.getByRole('heading', { level: 1, name: '标题' })).toHaveClass('text-[30px]');
    rerender(
      <Heading level={1} as="h3">
        标题
      </Heading>,
    );
    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('text-[30px]');
  });

  it('foil wraps the text in the flowing foil span', () => {
    render(
      <Heading level={2} foil>
        烫金
      </Heading>,
    );
    expect(screen.getByText('烫金')).toHaveClass('aui-foil-flow');
    expect(screen.getByRole('heading', { name: '烫金' })).toBeInTheDocument();
  });

  it('Eyebrow renders small upper-case text', () => {
    render(<Eyebrow>Agent UI</Eyebrow>);
    expect(screen.getByText('Agent UI')).toHaveClass('uppercase');
  });
});
