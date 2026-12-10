import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './dropdown-menu';

function Demo({ onLink }: { onLink: () => void }) {
  const [grid, setGrid] = useState(true);
  const [theme, setTheme] = useState('light');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>More</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
          Show grid
        </DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onSelect={onLink}>Copy link</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe('DropdownMenu', () => {
  it('a check item toggles and keeps the menu open', async () => {
    const user = userEvent.setup();
    render(<Demo onLink={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'More' }));
    const check = screen.getByRole('menuitemcheckbox', { name: 'Show grid' });
    expect(check).toHaveAttribute('aria-checked', 'true');
    await user.click(check);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Show grid' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('a radio item selects by keyboard, then the menu closes', async () => {
    const user = userEvent.setup();
    render(<Demo onLink={() => {}} />);
    screen.getByRole('button', { name: 'More' }).focus();
    await user.keyboard('{Enter}');
    // Edit, Show grid, Light, Dark
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // the bead lands, then the menu closes on its own
    await vi.waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('a submenu opens with ArrowRight and its item runs with Enter', async () => {
    const user = userEvent.setup();
    const onLink = vi.fn();
    render(<Demo onLink={onLink} />);
    screen.getByRole('button', { name: 'More' }).focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    await vi.waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Copy link' })).toHaveFocus(),
    );
    await user.keyboard('{Enter}');
    expect(onLink).toHaveBeenCalledOnce();
  });
});
