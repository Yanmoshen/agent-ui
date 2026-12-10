import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Tour } from './tour';

function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id="t-new">New</button>
      <button id="t-share">Share</button>
      <button onClick={() => setOpen(true)}>Start tour</button>
      <Tour
        open={open}
        onOpenChange={setOpen}
        steps={[
          { target: '#t-new', title: 'Create', description: 'Start here.' },
          { target: '#t-share', title: 'Invite', description: 'Share the link.' },
        ]}
      />
    </>
  );
}

describe('Tour', () => {
  it('Next and Back move between steps; arrow keys too; Esc ends and focus returns', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const start = screen.getByRole('button', { name: 'Start tour' });
    await user.click(start);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAccessibleName('Create');
    expect(dialog).toHaveTextContent('1 / 2');
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Invite');
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Create');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Invite');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Create');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(start).toHaveFocus();
  });
});
