import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Medal } from './medal';

describe('Medal', () => {
  it('renders tone, size and caption, with the artwork hidden', () => {
    const { container } = render(
      <Medal tone="silver" size={60}>
        第二名
      </Medal>,
    );
    const medal = container.firstElementChild as HTMLElement;
    expect(medal).toHaveAttribute('data-tone', 'silver');
    expect(medal).toHaveStyle({ '--aui-medal-size': '60px' });
    expect(screen.getByText('第二名')).toBeInTheDocument();
    expect(medal.querySelector('.aui-medal-disc')).toHaveAttribute('aria-hidden', 'true');
  });

  it('without a caption, a label makes it an image', () => {
    render(<Medal label="金牌" />);
    expect(screen.getByRole('img', { name: '金牌' })).toBeInTheDocument();
  });
});
