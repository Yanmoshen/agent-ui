import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Combobox } from './combobox';

const cities = [
  { value: 'sh', label: 'Shanghai' },
  { value: 'sz', label: 'Shenzhen' },
  { value: 'bj', label: 'Beijing' },
];

describe('Combobox', () => {
  it('filters as you type, marks the match, and Enter picks the active option', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox aria-label="City" options={cities} onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: 'City' });
    await user.type(input, 'sh');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('listbox');
    const options = within(list).getAllByRole('option');
    expect(options).toHaveLength(2);
    expect(options[0]!.querySelector('mark')).toHaveTextContent('Sh');
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('sz', cities[1]);
    expect(input).toHaveValue('Shenzhen');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the empty state, and takes a custom filter', async () => {
    const user = userEvent.setup();
    const initials: Record<string, string> = { sh: 'sh', sz: 'sz', bj: 'bj' };
    render(
      <Combobox
        aria-label="City"
        options={cities}
        emptyText="Nothing"
        filter={(o, q) => (initials[o.value]!.startsWith(q) ? { ranges: [[0, q.length]] } : false)}
      />,
    );
    const input = screen.getByRole('combobox');
    await user.type(input, 'bj');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await user.type(input, 'x');
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });
});
