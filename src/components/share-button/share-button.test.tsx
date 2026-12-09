import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShareButton } from './share-button';

describe('ShareButton', () => {
  it('opens a panel of targets; picking one runs it and closes', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <ShareButton
        targets={[
          { label: '复制链接', icon: <i />, onSelect },
          { label: '邮件', icon: <i /> },
        ]}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Share' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const target = screen.getByRole('button', { name: '复制链接' });
    expect(screen.getByRole('button', { name: '邮件' })).toHaveStyle({ '--aui-i': '1' });
    await user.click(target);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
