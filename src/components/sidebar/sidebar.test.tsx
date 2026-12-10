import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarTrigger,
} from './sidebar';

function Demo(props: React.ComponentProps<typeof Sidebar>) {
  return (
    <>
      <input aria-label="Search" />
      <Sidebar data-testid="sb" defaultValue="home" {...props}>
        <SidebarHeader>agent-ui</SidebarHeader>
        <SidebarContent>
          <SidebarItem value="home">Home</SidebarItem>
          <SidebarItem value="inbox" badge={12}>
            Inbox
          </SidebarItem>
          <SidebarGroup label="Projects">
            <SidebarItem value="site">Website</SidebarItem>
          </SidebarGroup>
        </SidebarContent>
        <SidebarTrigger />
      </Sidebar>
    </>
  );
}

describe('Sidebar', () => {
  it('is a navigation landmark with the active item marked', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: /Inbox/ }));
    expect(screen.getByRole('button', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('the trigger folds it into the rail and back', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(<Demo onCollapsedChange={onCollapsedChange} />);
    const sb = screen.getByTestId('sb');
    const trigger = screen.getByRole('button', { name: 'Collapse' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(trigger);
    expect(sb).toHaveAttribute('data-collapsed');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('button', { name: 'Expand' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await user.click(screen.getByRole('button', { name: 'Expand' }));
    expect(sb).not.toHaveAttribute('data-collapsed');
  });

  it('Ctrl+B toggles when the shortcut is on, but not while typing', async () => {
    const user = userEvent.setup();
    render(<Demo shortcut />);
    const sb = screen.getByTestId('sb');
    await user.keyboard('{Control>}b{/Control}');
    expect(sb).toHaveAttribute('data-collapsed');
    await user.keyboard('{Meta>}b{/Meta}');
    expect(sb).not.toHaveAttribute('data-collapsed');
    await user.click(screen.getByLabelText('Search'));
    await user.keyboard('{Control>}b{/Control}');
    expect(sb).not.toHaveAttribute('data-collapsed');
  });

  it('has no shortcut unless asked', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.keyboard('{Control>}b{/Control}');
    expect(screen.getByTestId('sb')).not.toHaveAttribute('data-collapsed');
  });

  it('groups fold', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const head = screen.getByRole('button', { name: 'Projects' });
    expect(head).toHaveAttribute('aria-expanded', 'true');
    await user.click(head);
    expect(head).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(head.getAttribute('aria-controls')!)).toHaveAttribute(
      'data-state',
      'closed',
    );
  });
});
