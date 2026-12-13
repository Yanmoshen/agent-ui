import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { clamp, fxVars } from '../text/shared';
import { useMotionGate } from '../use-motion-gate';
import { FLECK_TILE, GRAIN_TILE, grainTexture } from './grain';
import { FX_BG, OPAQUE, type BackgroundBaseProps } from './shared';

export type GrainBlend = 'normal' | 'soft-light' | 'overlay' | 'multiply' | 'screen';

export interface PaperGrainProps extends BackgroundBaseProps {
  /** Strength of the grain, 0–1. Default 0.4. */
  amount?: number;
  /** Grain size: 1 is fine film grain, 2–3 coarse paper. 0.5–4. Default 1. */
  scale?: number;
  /** Let the grain flicker like film (a few jumps a second). Default false. */
  animated?: boolean;
  /** Flicker rate while animated, frames per second, 1–24. Default 8. */
  fps?: number;
  /** How the grain mixes with what is under it. Default `normal`. */
  blend?: GrainBlend;
  /** Fibres and flakes of gold leaf in the paper, 0 (none) – 1. Default 0. */
  flecks?: number;
  /** Over the content (`over`, film grain) or between the page and the content (`under`, paper). Default `over`. */
  placement?: 'over' | 'under';
  /** Seed of the texture (another seed, another pattern). Default 7. */
  seed?: number;
}

/**
 * 颗粒纸感 — a fine paper or film grain over (or under) the content: film grain over a soft
 * paper cloud and fibrous mottle, white and black specks so it reads on light and dark pages.
 * Optional gold-leaf fibres and flakes catch the theme's gold. The textures are drawn once
 * per page on a canvas and tiled (nothing is generated per frame); `animated` jumps the grain
 * layer a few times a second with a stepped transform animation on the compositor. The layer
 * is decorative and never takes the pointer; it holds off screen and under reduced motion.
 */
export const PaperGrain = React.forwardRef<HTMLElement, PaperGrainProps>(
  (
    {
      as,
      amount = 0.4,
      scale = 1,
      animated = false,
      fps = 8,
      blend = 'normal',
      flecks = 0,
      placement = 'over',
      seed = 7,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const gate = useMotionGate(rootRef, animated);
    const [grain, setGrain] = React.useState<string | null>(null);
    const [fleck, setFleck] = React.useState<string | null>(null);
    const wantFlecks = flecks > 0;

    React.useEffect(() => {
      let live = true;
      void grainTexture('grain', seed).then((u) => live && setGrain(u));
      return () => {
        live = false;
      };
    }, [seed]);
    React.useEffect(() => {
      if (!wantFlecks) return;
      let live = true;
      void grainTexture('flecks', seed).then((u) => live && setFleck(u));
      return () => {
        live = false;
      };
    }, [seed, wantFlecks]);

    const sc = clamp(scale, 0.5, 4);
    const layer = (
      <span
        aria-hidden="true"
        className="aui-fx-bg-layer aui-fx-grain-layer"
        style={{ mixBlendMode: blend === 'normal' ? undefined : blend }}
      >
        {grain ? (
          <span
            className="aui-fx-grain-noise"
            style={{ animationDuration: `${(8 / clamp(fps, 1, 24)).toFixed(3)}s` }}
          />
        ) : null}
        {wantFlecks && fleck ? <span className="aui-fx-grain-flecks" /> : null}
      </span>
    );

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_BG, 'aui-fx-grain', className)}
        data-place={placement}
        data-animated={animated ? '' : undefined}
        data-paused={animated && !gate.running ? '' : undefined}
        style={fxVars(
          {
            '--fx-amt': clamp(amount, 0, 1) * OPAQUE,
            '--fx-tile': `${Math.round(GRAIN_TILE * sc)}px`,
            '--fx-grain': grain ? `url("${grain}")` : undefined,
            '--fx-fleck': fleck ? `url("${fleck}")` : undefined,
            '--fx-fleck-tile': `${Math.round(FLECK_TILE * Math.max(0.75, sc * 0.8))}px`,
            '--fx-flecks': clamp(flecks, 0, 1) * OPAQUE,
          },
          style,
        )}
        {...props}
      >
        {placement === 'under' ? layer : null}
        {children}
        {placement === 'over' ? layer : null}
      </Comp>
    );
  },
);
PaperGrain.displayName = 'PaperGrain';
