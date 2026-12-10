import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Grid } from './grid';

describe('Grid', () => {
  it('writes the columns and gap for every breakpoint, mobile first', () => {
    render(
      <Grid data-testid="g" columns={{ base: 4, md: 6, lg: 12 }} gap={{ base: 8, lg: 'xl' }}>
        <Grid.Item>A</Grid.Item>
      </Grid>,
    );
    const g = screen.getByTestId('g');
    const v = (n: string) => g.style.getPropertyValue(n);
    expect(v('--aui-grid-cols-base')).toBe('4');
    expect(v('--aui-grid-cols-sm')).toBe('4');
    expect(v('--aui-grid-cols-md')).toBe('6');
    expect(v('--aui-grid-cols-lg')).toBe('12');
    expect(v('--aui-grid-gap-base')).toBe('8px');
    expect(v('--aui-grid-gap-md')).toBe('8px');
    expect(v('--aui-grid-gap-lg')).toBe('var(--aui-space-xl)');
  });

  it('Grid.Item spans per breakpoint and never past the column count', () => {
    render(
      <Grid columns={{ base: 4, lg: 12 }}>
        <Grid.Item data-testid="i" span={{ base: 6, lg: 8 }} start={{ lg: 3 }} />
        <Grid.Item data-testid="f" span="full" />
      </Grid>,
    );
    const i = screen.getByTestId('i');
    const v = (n: string) => i.style.getPropertyValue(n);
    // 6 of 4 columns → the whole row
    expect(v('--aui-gi-start-base')).toBe('1');
    expect(v('--aui-gi-end-base')).toBe('-1');
    expect(v('--aui-gi-start-lg')).toBe('3');
    expect(v('--aui-gi-end-lg')).toBe('span 8');
    expect(screen.getByTestId('f').style.getPropertyValue('--aui-gi-end-md')).toBe('-1');
  });

  it('auto-fit mode, guides and custom breakpoints', () => {
    const { rerender, container } = render(<Grid data-testid="g" minChildWidth={120} />);
    expect(container.querySelector('.aui-grid-in')).toHaveAttribute('data-auto');
    expect(screen.getByTestId('g').style.getPropertyValue('--aui-grid-min')).toBe('120px');

    rerender(<Grid data-testid="g" columns={6} showGuides breakpoints={{ md: 300 }} />);
    expect(container.querySelectorAll('.aui-grid-guides > i')).toHaveLength(6);
    const style = container.querySelector('style');
    expect(style?.textContent).toContain('@container aui-grid (min-width:300px)');
  });
});
