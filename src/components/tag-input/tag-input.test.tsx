import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TagInput } from './tag-input';

describe('TagInput', () => {
  it('adds on comma and Enter, splits a paste on commas and newlines', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TagInput aria-label="Keywords" onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox', { name: 'Keywords' });
    expect(input).toHaveAttribute('spellcheck', 'false');
    await user.type(input, 'gold,');
    expect(onValueChange).toHaveBeenLastCalledWith(['gold']);
    await user.type(input, 'foil{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['gold', 'foil']);
    fireEvent.paste(input, { clipboardData: { getData: () => 'a, b\nc' } });
    expect(onValueChange).toHaveBeenLastCalledWith(['gold', 'foil', 'a', 'b', 'c']);
  });

  it('rejects duplicates (the existing tag shakes) and respects max', async () => {
    const user = userEvent.setup();
    const onReject = vi.fn();
    const onValueChange = vi.fn();
    const { container } = render(
      <TagInput
        aria-label="Keywords"
        defaultValue={['gold']}
        max={2}
        onReject={onReject}
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole('textbox');
    await user.type(input, 'gold{Enter}');
    expect(onReject).toHaveBeenCalledWith('gold', 'duplicate');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(container.querySelector('.aui-chip')).toHaveAttribute('data-aui-shake');
    await user.type(input, 'a{Enter}b{Enter}');
    expect(onReject).toHaveBeenLastCalledWith('b', 'max');
  });

  it('Backspace on an empty input selects the last tag, then deletes it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <TagInput aria-label="Keywords" defaultValue={['a', 'b']} onValueChange={onValueChange} />,
    );
    const input = screen.getByRole('textbox');
    await user.click(input);
    await user.keyboard('{Backspace}');
    const chips = container.querySelectorAll('.aui-chip');
    expect(chips[1]).toHaveAttribute('data-selected');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard('{Backspace}');
    await vi.waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(['a']));
  });
});
