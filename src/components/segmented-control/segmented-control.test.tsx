import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl, SegmentedControlItem } from './segmented-control';

function Example(props: Partial<React.ComponentProps<typeof SegmentedControl>>) {
  return (
    <SegmentedControl aria-label="Filter" defaultValue="all" {...props}>
      <SegmentedControlItem value="all">All</SegmentedControlItem>
      <SegmentedControlItem value="run">Running</SegmentedControlItem>
      <SegmentedControlItem value="done">Done</SegmentedControlItem>
    </SegmentedControl>
  );
}

describe('SegmentedControl', () => {
  it('is a labelled radiogroup with one checked radio', () => {
    render(<Example />);
    expect(screen.getByRole('radiogroup', { name: 'Filter' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
  });

  it('selects on click and calls onValueChange', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(screen.getByRole('radio', { name: 'Done' }));
    expect(screen.getByRole('radio', { name: 'Done' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'All' })).not.toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('done');
  });

  it('arrow keys move the selection and wrap around', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(screen.getByRole('radio', { name: 'All' })).toHaveFocus();
    await user.keyboard('{ArrowRight>}');
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Running' })).toBeChecked());
    await user.keyboard('{/ArrowRight}{ArrowLeft>}');
    await waitFor(() => expect(screen.getByRole('radio', { name: 'All' })).toBeChecked());
    await user.keyboard('{/ArrowLeft}{ArrowLeft>}');
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Done' })).toBeChecked());
    await user.keyboard('{/ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Done' })).toHaveFocus();
  });

  it('Tab enters on the checked item and leaves the group in one step', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example defaultValue="run" />
        <button type="button">after</button>
      </>,
    );
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Running' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  it('respects a controlled value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example value="run" onValueChange={onValueChange} />);
    await user.click(screen.getByRole('radio', { name: 'Done' }));
    expect(onValueChange).toHaveBeenCalledWith('done');
    // parent did not update value, so selection stays
    expect(screen.getByRole('radio', { name: 'Running' })).toBeChecked();
  });

  it('renders a decorative thumb and forwards ref/className', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(<Example ref={ref} className="extra" fullWidth />);
    expect(ref.current).toHaveClass('extra', 'w-full');
    expect(container.querySelector('[data-slot="segmented-thumb"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.getByRole('radio', { name: 'All' })).toHaveClass('flex-1');
  });
});
