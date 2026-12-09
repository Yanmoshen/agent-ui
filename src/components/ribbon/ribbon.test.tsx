import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Ribbon } from './ribbon';

describe('Ribbon', () => {
  it('renders a corner ribbon with text by default', () => {
    render(<Ribbon>推荐</Ribbon>);
    const r = screen.getByText('推荐');
    expect(r).toHaveAttribute('data-variant', 'corner');
    expect(r).toHaveAttribute('data-tone', 'foil');
  });

  it('a bookmark is an image named by its label', () => {
    render(<Ribbon variant="bookmark" tone="red" label="已收藏" />);
    const r = screen.getByRole('img', { name: '已收藏' });
    expect(r).toHaveAttribute('data-tone', 'red');
    expect(r.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
