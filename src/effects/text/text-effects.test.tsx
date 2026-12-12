import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  BounceIn,
  DebossText,
  EmbossText,
  ExtrudeText,
  FlipIn,
  FoilText,
  GlowText,
  LineReveal,
  LongShadowText,
  OutlineText,
  ShineText,
  StaggerFade,
  TrackingExpand,
  Typewriter,
  WaveText,
  WeightBreathe,
} from '../index';

const effects = [
  FoilText,
  ShineText,
  GlowText,
  OutlineText,
  DebossText,
  EmbossText,
  ExtrudeText,
  LongShadowText,
] as const;

describe('text effects (smoke)', () => {
  it('render all eight with one readable copy of the text each', () => {
    render(
      <div>
        {effects.map((Effect, i) => (
          <Effect key={i} as="h2" className="probe">
            {`烫金${i}`}
          </Effect>
        ))}
      </div>,
    );
    effects.forEach((_, i) => {
      // decorative copies are aria-hidden, so the accessible tree holds the text once
      const heading = screen.getByRole('heading', { level: 2, name: `烫金${i}` });
      expect(heading).toHaveClass('aui-fx', 'probe');
      expect(heading.querySelectorAll('.aui-fx-face')).toHaveLength(1);
      heading
        .querySelectorAll('.aui-fx-deco')
        .forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
    });
  });
});

const entrances = [
  Typewriter,
  StaggerFade,
  BounceIn,
  WaveText,
  FlipIn,
  LineReveal,
  TrackingExpand,
  WeightBreathe,
] as const;

describe('entrance effects (smoke)', () => {
  it('render all eight: the text read once, the split characters hidden and laid out', () => {
    render(
      <div>
        {entrances.map((Effect, i) => (
          <Effect key={i} as="h3" className="probe">
            {`逐字入场 ${i}`}
          </Effect>
        ))}
      </div>,
    );
    entrances.forEach((_, i) => {
      const heading = screen.getByRole('heading', { level: 3, name: `逐字入场 ${i}` });
      expect(heading).toHaveClass('aui-fx', 'aui-fx-enter', 'probe');
      const split = heading.querySelector('.aui-fx-split')!;
      expect(split).toHaveAttribute('aria-hidden', 'true');
      // every character is present from the start (LineReveal splits into lines instead;
      // StaggerFade's blurred copy is a second, decorative set)
      const units = [...split.querySelectorAll('.aui-fx-u')].filter(
        (el) => !el.closest('.aui-fx-stagger-soft'),
      );
      if (i !== 5) expect(units).toHaveLength(5);
    });
  });
});
