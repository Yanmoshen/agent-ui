import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Select, SelectGroup, SelectItem } from './select';

describe('Select', () => {
  it('is a named combobox trigger showing the placeholder', () => {
    render(
      <Select aria-label="Time zone" placeholder="Pick a zone">
        <SelectGroup label="Asia">
          <SelectItem value="bj">Beijing</SelectItem>
        </SelectGroup>
      </Select>,
    );
    const trigger = screen.getByRole('combobox', { name: 'Time zone' });
    expect(trigger).toHaveTextContent('Pick a zone');
    expect(trigger).toHaveAttribute('data-placeholder');
  });

  it('shows the selected option label', () => {
    render(
      <Select aria-label="Sort" defaultValue="new">
        <SelectItem value="new">Newest</SelectItem>
        <SelectItem value="old">Oldest</SelectItem>
      </Select>,
    );
    expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveTextContent('Newest');
  });
});
