/*
 * agent-ui/effects — decorative effects, a separate entry so apps that never use them
 * do not ship them. Styles live in the main stylesheet (agent-ui/styles.css or
 * agent-ui/theme.css).
 */
export { useMotionGate, type MotionGate } from './use-motion-gate';
export {
  goldRamps,
  inkOnGold,
  themeRamps,
  rampFrom,
  type TextEffectBaseProps,
  type TextEffectElement,
} from './text/shared';

/* ---------- phase 4 · batch 1: text ---------- */
export { FoilText, type FoilTextProps, type FoilPreset } from './text/foil-text';
export { ShineText, type ShineTextProps, type ShineTrigger } from './text/shine-text';
export { GlowText, type GlowTextProps } from './text/glow-text';
export { OutlineText, type OutlineTextProps } from './text/outline-text';
export { DebossText, type DebossTextProps } from './text/deboss-text';
export { EmbossText, type EmbossTextProps, type EmbossMaterial } from './text/emboss-text';
export { ExtrudeText, type ExtrudeTextProps } from './text/extrude-text';
export { LongShadowText, type LongShadowTextProps } from './text/long-shadow-text';
