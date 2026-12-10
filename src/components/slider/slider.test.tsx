import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Slider } from './slider';

describe('Slider', () => {
  it('arrow keys step the value; the bubble and aria-valuetext use formatValue', () => {
    const onValueChange = vi.fn();
    render(
      <Slider
        aria-label="Volume"
        defaultValue={[40]}
        step={5}
        formatValue={(v) => `${v}%`}
        onValueChange={onValueChange}
      />,
    );
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    expect(thumb).toHaveAttribute('aria-valuenow', '40');
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb).toHaveAttribute('aria-valuenow', '45');
    expect(thumb).toHaveAttribute('aria-valuetext', '45%');
    fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    expect(onValueChange).toHaveBeenLastCalledWith([35]);
  });

  it('a range has two thumbs that step independently', () => {
    render(<Slider aria-label="Price" defaultValue={[200, 680]} max={1000} step={10} />);
    const [lo, hi] = screen.getAllByRole('slider');
    expect(lo).toHaveAccessibleName('Price minimum');
    expect(hi).toHaveAccessibleName('Price maximum');
    hi!.focus();
    fireEvent.keyDown(hi!, { key: 'ArrowRight' });
    lo!.focus();
    fireEvent.keyDown(lo!, { key: 'ArrowLeft' });
    expect(lo).toHaveAttribute('aria-valuenow', '190');
    expect(hi).toHaveAttribute('aria-valuenow', '690');
  });

  it('snaps to uneven marks: arrows walk mark to mark', () => {
    render(<Slider aria-label="Speed" defaultValue={[10]} marks={[0, 10, 50, 100]} />);
    const thumb = screen.getByRole('slider');
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb).toHaveAttribute('aria-valuenow', '50');
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(thumb).toHaveAttribute('aria-valuenow', '100');
    expect(document.querySelector('.aui-slider-tick[data-active]')).toHaveTextContent('100');
  });
});
