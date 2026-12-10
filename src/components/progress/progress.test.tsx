import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CircularProgress } from '../circular-progress/circular-progress';
import { Progress } from './progress';

describe('Progress', () => {
  it('exposes its value and drives --aui-v as a percentage', () => {
    render(<Progress aria-label="Upload" value={30} max={60} />);
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar).toHaveAttribute('aria-valuenow', '30');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '60');
    expect(bar.style.getPropertyValue('--aui-v')).toBe('50');
  });

  it('is indeterminate without a value, and complete at max', () => {
    const { rerender } = render(<Progress aria-label="Preparing" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).toHaveAttribute('data-indeterminate');
    rerender(<Progress aria-label="Preparing" value={100} />);
    expect(bar).toHaveAttribute('data-complete');
  });

  it('steps: one segment per step, value = finished steps', () => {
    render(<Progress aria-label="Checkout" steps={5} value={2} valueText="Step 2 of 5" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 2 of 5');
    expect(bar.querySelectorAll('[data-done]')).toHaveLength(2);
  });
});

describe('CircularProgress', () => {
  it('has progressbar aria values, clamped to 0–100', () => {
    const { rerender } = render(<CircularProgress aria-label="Processing" value={35} />);
    const ring = screen.getByRole('progressbar', { name: 'Processing' });
    expect(ring).toHaveAttribute('aria-valuenow', '35');
    expect(ring).toHaveAttribute('aria-valuemax', '100');
    rerender(<CircularProgress aria-label="Processing" value={140} />);
    expect(ring).toHaveAttribute('aria-valuenow', '100');
    expect(ring).toHaveAttribute('data-complete');
  });

  it('indeterminate has no value', () => {
    render(<CircularProgress aria-label="Loading" size="sm" />);
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
  });
});
