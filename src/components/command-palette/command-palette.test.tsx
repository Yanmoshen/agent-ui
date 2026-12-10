import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette, type CommandGroup, type CommandPage } from './command-palette';
import { matchCommand } from './fuzzy';

const GROUPS: CommandGroup[] = [
  {
    heading: 'Components',
    items: [
      { id: 'progress', label: '进度条', description: 'Progress', keywords: ['jdt'] },
      { id: 'slider', label: '滑块', description: 'Slider', keywords: ['hk'] },
      { id: 'tabs', label: '标签页', description: 'Tabs', keywords: ['bqy'] },
    ],
  },
  { heading: 'Actions', items: [{ id: 'theme', label: 'Theme…', page: 'theme' }] },
];
const PAGES: Record<string, CommandPage> = {
  theme: {
    title: 'Theme',
    groups: [
      {
        heading: 'Theme',
        items: [
          { id: 'light', label: 'Light' },
          { id: 'dark', label: 'Dark' },
        ],
      },
    ],
  },
};

describe('CommandPalette', () => {
  it('pinyin initials in keywords match and mark the Chinese label', async () => {
    expect(matchCommand(GROUPS[0]!.items[0]!, 'jdt')?.label).toEqual([0, 1, 2]);
    const user = userEvent.setup();
    render(<CommandPalette defaultOpen groups={GROUPS} pages={PAGES} />);
    await user.type(screen.getByRole('combobox'), 'jdt');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('进度条');
    expect(options[0]!.querySelectorAll('mark')).not.toHaveLength(0);
  });

  it('opens a nested page and Backspace on an empty query goes back', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<CommandPalette defaultOpen groups={GROUPS} pages={PAGES} onSelect={onSelect} />);
    const input = screen.getByRole('combobox');
    await user.type(input, 'theme{Enter}');
    expect(screen.getByRole('dialog')).toHaveTextContent('Theme');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      expect.stringContaining('Light'),
      expect.stringContaining('Dark'),
    ]);
    expect(input).toHaveValue('');
    await user.keyboard('{Backspace}');
    expect(within(screen.getByRole('listbox')).getByText('进度条')).toBeInTheDocument();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'slider' }));
  });
});
