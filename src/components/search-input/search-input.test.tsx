import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SearchInput } from './search-input';

describe('SearchInput', () => {
  it('is a searchbox; Ctrl+K focuses it, Esc clears', async () => {
    const user = userEvent.setup();
    render(<SearchInput aria-label="Search components" />);
    const box = screen.getByRole('searchbox', { name: 'Search components' });
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(box).toHaveFocus();
    await user.type(box, 'btn');
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(box).toHaveValue('');
  });

  it('collapsible: closed until focused, then open', async () => {
    const user = userEvent.setup();
    const { container } = render(<SearchInput aria-label="Files" collapsible shortcut={false} />);
    const wrap = container.querySelector('.aui-search')!;
    expect(wrap).toHaveAttribute('data-state', 'closed');
    await user.click(screen.getByRole('searchbox'));
    expect(wrap).toHaveAttribute('data-state', 'open');
  });
});
