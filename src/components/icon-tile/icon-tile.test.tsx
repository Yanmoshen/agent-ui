import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StarIcon } from '../icon/icon';
import { IconTile } from './icon-tile';

describe('IconTile', () => {
  it('renders tone and size, with the icon hidden from assistive tech', () => {
    const { container } = render(
      <IconTile tone="success" size="lg">
        <StarIcon />
      </IconTile>,
    );
    const tile = container.firstElementChild!;
    expect(tile).toHaveClass('aui-tile');
    expect(tile).toHaveAttribute('data-tone', 'success');
    expect(tile).toHaveAttribute('data-size', 'lg');
    expect(tile.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('defaults to soft, md', () => {
    const { container } = render(<IconTile />);
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'soft');
    expect(container.firstElementChild).toHaveAttribute('data-size', 'md');
  });
});
