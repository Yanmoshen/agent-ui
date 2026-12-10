import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary, ErrorFallback } from './error-fallback';

let broken = true;
function Chart() {
  if (broken) throw new TypeError("Cannot read properties of undefined (reading 'map')");
  return <p>Chart OK</p>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    broken = true;
    // React logs caught render errors; keep the test output clean
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('renders the fallback in place of the failed region only; Retry resets it', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn(() => {
      broken = false;
    });
    render(
      <div>
        <p>Header still works</p>
        <ErrorBoundary onReset={onReset}>
          <Chart />
        </ErrorBoundary>
      </div>,
    );
    expect(screen.getByText('Header still works')).toBeInTheDocument();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('This part did not load');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Chart OK')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a render-prop fallback gets the error and reset', async () => {
    const user = userEvent.setup();
    function App() {
      const [n, setN] = useState(0);
      return (
        <ErrorBoundary
          onReset={() => {
            broken = false;
            setN(n + 1);
          }}
          fallback={({ error, reset }) => (
            <button type="button" onClick={() => void reset()}>
              {(error as Error).name}
            </button>
          )}
        >
          <Chart />
        </ErrorBoundary>
      );
    }
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'TypeError' }));
    expect(await screen.findByText('Chart OK')).toBeInTheDocument();
  });
});

describe('ErrorFallback', () => {
  it('the details toggle opens the stack panel', async () => {
    const user = userEvent.setup();
    render(<ErrorFallback error={new Error('boom')} />);
    const toggle = screen.getByRole('button', { name: 'Error details' });
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(panel).toHaveAttribute('data-state', 'closed');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toHaveAttribute('data-state', 'open');
    expect(panel).toHaveTextContent('Error: boom');
  });
});
