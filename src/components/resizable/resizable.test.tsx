import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './resizable';

function Demo({ onLayout }: { onLayout?: (s: number[]) => void }) {
  return (
    <ResizablePanelGroup onLayout={onLayout} autoSaveId="test-layout">
      <ResizablePanel data-testid="files" defaultSize={25} minSize={15} collapsible>
        Files
      </ResizablePanel>
      <ResizableHandle aria-label="Files width" />
      <ResizablePanel defaultSize={45} minSize={25}>
        Editor
      </ResizablePanel>
      <ResizableHandle aria-label="Preview width" />
      <ResizablePanel defaultSize={30} minSize={20}>
        Preview
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

describe('Resizable', () => {
  it('handles are separators with aria values', () => {
    window.localStorage.clear();
    render(<Demo />);
    const h = screen.getByRole('separator', { name: 'Files width' });
    expect(h).toHaveAttribute('aria-orientation', 'vertical');
    expect(h).toHaveAttribute('aria-valuenow', '25');
    expect(h).toHaveAttribute('aria-valuemin', '0');
    expect(h).toHaveAttribute('aria-valuemax', '45');
    expect(h).toHaveAttribute('aria-controls', screen.getByTestId('files').id);
  });

  it('arrow keys move 5%, Home / End go to the limits, and onLayout reports it', async () => {
    window.localStorage.clear();
    const onLayout = vi.fn();
    const user = userEvent.setup();
    render(<Demo onLayout={onLayout} />);
    const h = screen.getByRole('separator', { name: 'Files width' });
    h.focus();
    await user.keyboard('{ArrowRight}');
    expect(h).toHaveAttribute('aria-valuenow', '30');
    expect(onLayout).toHaveBeenLastCalledWith([30, 40, 30]);
    await user.keyboard('{End}');
    expect(onLayout).toHaveBeenLastCalledWith([45, 25, 30]);
    await user.keyboard('{Home}');
    expect(onLayout).toHaveBeenLastCalledWith([15, 55, 30]);
    // the Editor cannot go below its 25% minimum
    const p = screen.getByRole('separator', { name: 'Preview width' });
    p.focus();
    await user.keyboard(
      '{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}',
    );
    expect(onLayout.mock.lastCall?.[0][1]).toBe(25);
  });

  it('Enter collapses a collapsible panel and reopens it at its old size', async () => {
    window.localStorage.clear();
    const onLayout = vi.fn();
    const user = userEvent.setup();
    render(<Demo onLayout={onLayout} />);
    const h = screen.getByRole('separator', { name: 'Files width' });
    h.focus();
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('files')).toHaveAttribute('data-collapsed');
    expect(h).toHaveAttribute('aria-valuenow', '0');
    expect(onLayout).toHaveBeenLastCalledWith([0, 70, 30]);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('files')).not.toHaveAttribute('data-collapsed');
    expect(onLayout).toHaveBeenLastCalledWith([30, 40, 30]);
  });

  it('stepping below the minimum collapses; double-click resets; the layout is saved', async () => {
    window.localStorage.clear();
    const onLayout = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<Demo onLayout={onLayout} />);
    const h = screen.getByRole('separator', { name: 'Files width' });
    h.focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(onLayout).toHaveBeenLastCalledWith([15, 55, 30]);
    await user.keyboard('{ArrowLeft}');
    expect(onLayout).toHaveBeenLastCalledWith([0, 70, 30]);
    await user.keyboard('{ArrowRight}');
    expect(onLayout).toHaveBeenLastCalledWith([15, 55, 30]);
    expect(JSON.parse(window.localStorage.getItem('aui-resizable:test-layout')!)).toEqual([
      15, 55, 30,
    ]);
    unmount();
    render(<Demo />);
    expect(screen.getByRole('separator', { name: 'Files width' })).toHaveAttribute(
      'aria-valuenow',
      '15',
    );
    fireEvent.doubleClick(screen.getByRole('separator', { name: 'Files width' }));
    expect(screen.getByRole('separator', { name: 'Files width' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
  });
});
