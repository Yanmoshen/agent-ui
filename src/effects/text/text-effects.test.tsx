import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DebossText,
  EmbossText,
  ExtrudeText,
  FoilText,
  GlowText,
  LongShadowText,
  OutlineText,
  ShineText,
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
