import { act, render } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMotionGate, type MotionGate } from './use-motion-gate';

type IOCallback = (entries: Array<Pick<IntersectionObserverEntry, 'isIntersecting'>>) => void;

let ioCallbacks: IOCallback[] = [];
let disconnects = 0;
let reducedMatches = false;
let mqlListeners: Array<() => void> = [];

class FakeIO {
  constructor(cb: IOCallback) {
    ioCallbacks.push(cb);
  }
  observe() {}
  unobserve() {}
  disconnect() {
    disconnects++;
  }
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  ioCallbacks = [];
  disconnects = 0;
  reducedMatches = false;
  mqlListeners = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return reducedMatches;
      },
      addEventListener: (_: string, fn: () => void) => mqlListeners.push(fn),
      removeEventListener: () => {},
    })),
  );
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function Probe({ enabled = true, onGate }: { enabled?: boolean; onGate: (g: MotionGate) => void }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const gate = useMotionGate(ref, enabled);
  onGate(gate);
  return <span ref={ref}>x</span>;
}

function renderProbe(enabled = true) {
  let gate!: MotionGate;
  const utils = render(<Probe enabled={enabled} onGate={(g) => (gate = g)} />);
  return { ...utils, gate: () => gate };
}

describe('useMotionGate', () => {
  it('runs while on screen and stops when scrolled away', () => {
    const { gate } = renderProbe();
    expect(gate().running).toBe(true);
    act(() => ioCallbacks[0]?.([{ isIntersecting: false }]));
    expect(gate()).toMatchObject({ running: false, inView: false });
    act(() => ioCallbacks[0]?.([{ isIntersecting: true }]));
    expect(gate().running).toBe(true);
  });

  it('stops while the tab is hidden', () => {
    const { gate } = renderProbe();
    act(() => setVisibility('hidden'));
    expect(gate()).toMatchObject({ running: false, pageVisible: false });
    act(() => setVisibility('visible'));
    expect(gate().running).toBe(true);
  });

  it('never runs under reduced motion, and follows the setting when it changes', () => {
    reducedMatches = true;
    const { gate } = renderProbe();
    expect(gate()).toMatchObject({ running: false, reduced: true });
    reducedMatches = false;
    act(() => mqlListeners.forEach((fn) => fn()));
    expect(gate()).toMatchObject({ running: true, reduced: false });
  });

  it('observes nothing when disabled, and disconnects on unmount', () => {
    const off = renderProbe(false);
    expect(ioCallbacks).toHaveLength(0);
    expect(off.gate().running).toBe(false);
    off.unmount();

    const on = renderProbe(true);
    expect(ioCallbacks).toHaveLength(1);
    on.unmount();
    expect(disconnects).toBe(1);
  });
});
