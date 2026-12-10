import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '../button/button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  type DrawerSide,
} from './drawer';

const Demo = ({ side }: { side: DrawerSide }) => (
  <Drawer>
    <DrawerTrigger asChild>
      <Button>Open {side}</Button>
    </DrawerTrigger>
    <DrawerContent side={side} aria-describedby={undefined}>
      <DrawerHeader>
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <button type="button">Chip</button>
      </DrawerBody>
    </DrawerContent>
  </Drawer>
);

describe('Drawer', () => {
  it.each(['right', 'left', 'bottom'] as const)(
    'opens on the %s side, focuses the panel and Esc closes it',
    async (side) => {
      const user = userEvent.setup();
      render(<Demo side={side} />);
      const trigger = screen.getByRole('button', { name: `Open ${side}` });
      await user.click(trigger);
      const dialog = screen.getByRole('dialog', { name: 'Filters' });
      expect(dialog).toHaveAttribute('data-side', side);
      expect(dialog).toHaveFocus();
      expect(document.querySelector('.aui-drawer-handle') != null).toBe(side === 'bottom');
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    },
  );

  it('the × in the header closes it', async () => {
    const user = userEvent.setup();
    render(<Demo side="right" />);
    await user.click(screen.getByRole('button', { name: 'Open right' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
