import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

const current = () => screen.getByRole('button', { current: 'page' });

describe('Pagination', () => {
  it('next moves one page', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination total={512} defaultPage={6} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(7);
    expect(current()).toHaveAccessibleName('Page 7');
  });

  it('the ellipsis jumps five pages', async () => {
    const user = userEvent.setup();
    render(<Pagination total={512} defaultPage={6} />);
    await user.click(screen.getByRole('button', { name: 'Next 5 pages' }));
    expect(current()).toHaveAccessibleName('Page 11');
    await user.click(screen.getByRole('button', { name: 'Previous 5 pages' }));
    expect(current()).toHaveAccessibleName('Page 6');
  });

  it('an invalid jump shakes the field and keeps the page', async () => {
    const user = userEvent.setup();
    render(<Pagination total={512} defaultPage={6} />);
    const input = screen.getByRole('textbox', { name: 'Page number' });
    await user.type(input, '999{Enter}');
    expect(input).toHaveAttribute('data-aui-shake');
    expect(current()).toHaveAccessibleName('Page 6');
    await user.clear(input);
    await user.type(input, '20{Enter}');
    expect(current()).toHaveAccessibleName('Page 20');
  });
});
