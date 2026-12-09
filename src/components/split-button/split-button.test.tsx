import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SplitButton, SplitButtonItem } from './split-button';

describe('SplitButton', () => {
  it('runs the main action and opens the menu from the caret', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSelect = vi.fn();
    render(
      <SplitButton
        onClick={onClick}
        menuLabel="更多发布方式"
        menu={<SplitButtonItem onSelect={onSelect}>定时发布</SplitButtonItem>}
      >
        发布
      </SplitButton>,
    );
    await user.click(screen.getByRole('button', { name: '发布' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();

    const caret = screen.getByRole('button', { name: '更多发布方式' });
    await user.click(caret);
    expect(caret).toHaveAttribute('aria-expanded', 'true');
    expect(caret).toHaveAttribute('data-state', 'open');
    await user.click(screen.getByRole('menuitem', { name: '定时发布' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('names the caret "More options" by default', () => {
    render(<SplitButton menu={null}>Go</SplitButton>);
    expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
  });
});
