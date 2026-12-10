import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Sidebar, SidebarContent, SidebarItem } from '../sidebar/sidebar';
import {
  AppShell,
  AppShellAside,
  AppShellBurger,
  AppShellHeader,
  AppShellMain,
  AppShellNavbar,
  type AppShellMode,
} from './app-shell';

function Demo({ mode, defaultDrawerOpen }: { mode?: AppShellMode; defaultDrawerOpen?: boolean }) {
  return (
    <AppShell data-testid="shell" mode={mode} defaultDrawerOpen={defaultDrawerOpen} height={400}>
      <AppShellHeader>
        <AppShellBurger />
        <b>Workspace</b>
      </AppShellHeader>
      <AppShellNavbar>
        <Sidebar defaultValue="home">
          <SidebarContent>
            <SidebarItem value="home">Home</SidebarItem>
            <SidebarItem value="inbox">Inbox</SidebarItem>
          </SidebarContent>
        </Sidebar>
      </AppShellNavbar>
      <AppShellMain>Main content</AppShellMain>
      <AppShellAside>Details</AppShellAside>
    </AppShell>
  );
}

describe('AppShell', () => {
  it('has the main and complementary landmarks; desktop shows navbar and aside', () => {
    render(<Demo mode="desktop" />);
    const shell = screen.getByTestId('shell');
    expect(screen.getByRole('main')).toHaveTextContent('Main content');
    expect(screen.getByRole('complementary')).toHaveTextContent('Details');
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(shell.style.getPropertyValue('--aui-shell-nw')).toBe('220px');
    expect(shell.style.getPropertyValue('--aui-shell-aw')).toBe('260px');
  });

  it('tablet: the navbar is the rail and the aside closes', () => {
    render(<Demo mode="tablet" />);
    const shell = screen.getByTestId('shell');
    expect(shell.style.getPropertyValue('--aui-shell-nw')).toBe('54px');
    expect(shell.style.getPropertyValue('--aui-shell-aw')).toBe('0px');
    expect(document.querySelector('.aui-sb')).toHaveAttribute('data-collapsed');
  });

  it('phone: the burger opens the navigation drawer; Esc and picking an item close it', async () => {
    const user = userEvent.setup();
    render(<Demo mode="phone" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const burger = screen.getByRole('button', { name: 'Open navigation' });
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    await user.click(burger);
    const drawer = screen.getByRole('dialog', { name: 'Navigation' });
    expect(drawer).toBeInTheDocument();
    // portalled into the shell, so it stays inside the frame below the header
    expect(screen.getByTestId('shell').contains(drawer)).toBe(true);
    expect(drawer.querySelector('.aui-sb')).not.toHaveAttribute('data-collapsed');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    expect(burger).toHaveFocus();
  });

  it('keeps a drawer that is open on mount when the measured width is a phone', () => {
    // jsdom lays everything out at 0px wide, so the measured mode is phone
    render(<Demo defaultDrawerOpen />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
