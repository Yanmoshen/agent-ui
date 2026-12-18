import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Statistic } from './statistic';
import { formatStatisticNumber, resolveTrendTone } from './statistic-format';

describe('Statistic formatting & trend conventions', () => {
  it('formats numbers via Intl.NumberFormat with precision and currency options', () => {
    expect(formatStatisticNumber(1284620.5, { locale: 'zh-CN', precision: 2 })).toBe(
      '1,284,620.50',
    );
    expect(
      formatStatisticNumber(0.684, {
        locale: 'en-US',
        format: { style: 'percent', minimumFractionDigits: 1 },
      }),
    ).toBe('68.4%');
    expect(formatStatisticNumber('N/A')).toBe('N/A');
    expect(formatStatisticNumber(Number.NaN)).toBe('—');
  });

  it('resolves trend color tones across default, cn-finance and gold conventions', () => {
    expect(resolveTrendTone('up', 'default')).toBe('green');
    expect(resolveTrendTone('down', 'default')).toBe('wine');
    expect(resolveTrendTone('flat', 'default')).toBe('neutral');

    expect(resolveTrendTone('up', 'cn-finance')).toBe('wine');
    expect(resolveTrendTone('down', 'cn-finance')).toBe('green');

    expect(resolveTrendTone('up', 'gold')).toBe('gold');
    expect(resolveTrendTone('down', 'gold')).toBe('wine');
  });

  it('renders formatted value, trend badge, and skeleton loading state', () => {
    const { container, rerender } = render(
      <Statistic
        title="月度营收"
        value={98234.5}
        prefix="¥"
        precision={2}
        animate={false}
        trend="up"
        trendValue="+12.4%"
        trendConvention="cn-finance"
      />,
    );
    expect(screen.getByText('月度营收')).toBeInTheDocument();
    expect(screen.getByText('98,234.50')).toBeInTheDocument();
    expect(container.querySelector('.aui-stat-trend')).toHaveAttribute('data-tone', 'wine');

    rerender(<Statistic title="月度营收" value={0} loading />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelectorAll('.aui-skel').length).toBeGreaterThan(0);
  });
});
