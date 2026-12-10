import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MultiSelect } from './multi-select';

const people = ['Ann', 'Bob', 'Cid', 'Dee', 'Eve'].map((n) => ({ value: n, label: n }));

describe('MultiSelect', () => {
  it('shows chips up to maxVisible and folds the rest into +N', () => {
    render(
      <MultiSelect
        aria-label="Owners"
        options={people}
        defaultValue={['Ann', 'Bob', 'Cid', 'Dee']}
        maxVisible={2}
      />,
    );
    const field = screen.getByRole('combobox', { name: 'Owners' });
    expect(field).toHaveTextContent('+2');
    expect(screen.getByRole('button', { name: 'Remove Ann' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Cid' })).toBeNull();
  });

  it('toggles from the keyboard and offers select all / clear', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <MultiSelect
        aria-label="Owners"
        options={people}
        onValueChange={onValueChange}
        selectAllLabel="All"
        clearLabel="None"
      />,
    );
    screen.getByRole('combobox').focus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['Ann']);
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['Ann', 'Bob', 'Cid', 'Dee', 'Eve']);
    await user.click(screen.getByRole('button', { name: 'None' }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });
});
