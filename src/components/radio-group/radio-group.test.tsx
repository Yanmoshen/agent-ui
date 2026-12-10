import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RadioGroup, RadioGroupItem } from './radio-group';

describe('RadioGroup', () => {
  it('is a labelled radiogroup; arrow keys move the selection', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Frequency" defaultValue="hour" onValueChange={onValueChange}>
        <RadioGroupItem value="each">Each</RadioGroupItem>
        <RadioGroupItem value="hour" description="Recommended">
          Hourly
        </RadioGroupItem>
        <RadioGroupItem value="day">Daily</RadioGroupItem>
      </RadioGroup>,
    );
    expect(screen.getByRole('radiogroup', { name: 'Frequency' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Hourly/ })).toBeChecked();
    await user.tab();
    await user.keyboard('{ArrowDown>}');
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked());
    await user.keyboard('{/ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith('day');
  });

  it('card variant renders title, description and price; no bead', () => {
    const { container } = render(
      <RadioGroup aria-label="Plan" variant="card" orientation="horizontal" defaultValue="team">
        <RadioGroupItem value="team" description="Up to 20" price="¥ 99">
          Team
        </RadioGroupItem>
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: /Team.*Up to 20.*¥ 99/ })).toBeChecked();
    expect(container.querySelector('.aui-radio-bead')).toBeNull();
  });
});
