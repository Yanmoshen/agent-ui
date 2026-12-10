import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Steps } from './steps';

const ITEMS = [{ title: 'Account' }, { title: 'Profile' }, { title: 'Preferences' }];

describe('Steps', () => {
  it('marks the current step with aria-current and lets a done step go back', async () => {
    const user = userEvent.setup();
    render(<Steps items={ITEMS} defaultValue={2} />);
    const items = screen.getAllByRole('listitem');
    expect(items[2]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).not.toHaveAttribute('aria-current');
    await user.click(screen.getByRole('button', { name: 'Go back to Account' }));
    expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
  });
});
