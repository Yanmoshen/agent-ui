import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

describe('ToggleGroup', () => {
  it('multiple: items toggle aria-pressed', async () => {
    const user = userEvent.setup();
    render(
      <ToggleGroup type="multiple" aria-label="Format" defaultValue={['b']}>
        <ToggleGroupItem value="b" aria-label="Bold">
          B
        </ToggleGroupItem>
        <ToggleGroupItem value="i" aria-label="Italic">
          I
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Italic' }));
    expect(screen.getByRole('button', { name: 'Italic' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('single without deselect always keeps one', async () => {
    const user = userEvent.setup();
    render(
      <ToggleGroup type="single" aria-label="Align" defaultValue="left" allowDeselect={false}>
        <ToggleGroupItem value="left" aria-label="Left">
          L
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Right">
          R
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    const left = screen.getByRole('radio', { name: 'Left' });
    await user.click(left);
    expect(left).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('radio', { name: 'Right' }));
    expect(screen.getByRole('radio', { name: 'Right' })).toHaveAttribute('aria-checked', 'true');
  });
});
