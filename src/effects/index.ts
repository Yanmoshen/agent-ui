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

/* ---------- phase 4 · batch 2: entrances ---------- */
export { graphemes, splitText, type SplitBy, type SplitToken } from './entrance/split';
export {
  type EntranceActions,
  type EntranceBaseProps,
  type EntranceState,
  type EntranceTrigger,
  type OneShotProps,
} from './entrance/shared';
export { Typewriter, type TypewriterProps, type CaretShape } from './entrance/typewriter';
export { typewriterSteps, type TypeStep, type TypeTiming } from './entrance/typewriter-steps';
export {
  StaggerFade,
  type StaggerFadeProps,
  type EntranceDirection,
} from './entrance/stagger-fade';
export { BounceIn, type BounceInProps } from './entrance/bounce-in';
export { WaveText, type WaveTextProps } from './entrance/wave-text';
export { FlipIn, type FlipInProps } from './entrance/flip-in';
export { LineReveal, type LineRevealProps } from './entrance/line-reveal';
export { TrackingExpand, type TrackingExpandProps } from './entrance/tracking-expand';
export { WeightBreathe, type WeightBreatheProps } from './entrance/weight-breathe';

/* ---------- phase 4 · batch 9: gold-dust particles ---------- */
export { GoldDust, type GoldDustProps } from './particles/gold-dust';
export {
  CelebrateButton,
  useCelebrate,
  type BurstOptions,
  type CelebrateApi,
  type CelebrateButtonProps,
  type CelebratePoint,
  type ShowerOptions,
} from './particles/celebrate';
export { CursorTrail, type CursorTrailProps } from './particles/cursor-trail';
export { HoverSplash, type HoverSplashProps } from './particles/hover-splash';
export { DustText, type DustTextActions, type DustTextProps } from './particles/dust-text';

/* ---------- phase 4 · batch 10: story effects ---------- */
export {
  PourText,
  WINES,
  type PourTextActions,
  type PourTextProps,
  type WineColors,
} from './story/pour-text';
export { InkText, type InkTextActions, type InkTextProps } from './story/ink-text';
export { ChampagneProgress, type ChampagneProgressProps } from './story/champagne-progress';
export {
  GoldStamp,
  type GoldStampActions,
  type GoldStampPlacement,
  type GoldStampProps,
} from './story/gold-stamp';
export { WaxSeal, WAXES, type WaxColors, type WaxSealProps } from './story/wax-seal';
export type { StrokeData } from './strokes';

/* ---------- phase 4 · batch 3: text transforms ---------- */
export { type TransformActions, type TransformBaseProps } from './transform/shared';
export { type MotionEasing } from './transform/motion';
export {
  NumberRoll,
  numberCells,
  reelTravel,
  type NumberCell,
  type NumberRollFormat,
  type NumberRollProps,
  type RollDirection,
  type RollLeading,
} from './transform/number-roll';
export {
  FlapDisplay,
  FLAP_CHARSETS,
  flapSequence,
  type FlapCellStyle,
  type FlapCharset,
  type FlapDisplayProps,
} from './transform/flap-display';
export {
  ScrambleText,
  GLYPH_POOLS,
  type GlyphPool,
  type ScrambleOrder,
  type ScrambleTextProps,
  type ScrambleTrigger,
} from './transform/scramble-text';
export {
  RotatingWords,
  type RotateTransition,
  type RotatingWordsProps,
} from './transform/rotating-words';
export { MorphWord, morphPlan, type MorphPlan, type MorphWordProps } from './transform/morph-word';
export { SliceGlitch, type SliceGlitchProps, type SliceTrigger } from './transform/slice-glitch';

/* ---------- phase 4 · batch 4: strokes and lines ---------- */
export { type StrokeActions, type StrokeOneShotProps, type StrokeTrigger } from './stroke/shared';
export {
  annotateStrokes,
  lineBoxes,
  penStroke,
  type AnnotateType,
  type ArrowFrom,
  type PenStroke,
  type UnderlineStyle,
} from './stroke/geometry';
export { HandwriteText, type HandwriteTextProps } from './stroke/handwrite-text';
export { GoldUnderline, type GoldUnderlineProps } from './stroke/gold-underline';
export { Highlighter, type HighlighterProps } from './stroke/highlighter';
export {
  AnnotateGroup,
  HandAnnotate,
  type AnnotateGroupProps,
  type HandAnnotateProps,
} from './stroke/hand-annotate';
export {
  LineDraw,
  type LineDrawEasing,
  type LineDrawOrder,
  type LineDrawProps,
} from './stroke/line-draw';
export {
  CircularText,
  circlePath,
  type CircularDirection,
  type CircularTextProps,
} from './stroke/circular-text';

/* ---------- phase 4 · batch 5: pointer ---------- */
export {
  dockShifts,
  falloff,
  smoothK,
  springAtRest,
  stepSpring,
  type FalloffCurve,
  type Spring,
} from './pointer/engine';
export { SpotlightText, type SpotlightTextProps } from './pointer/spotlight-text';
export { ProximityScale, type ProximityScaleProps } from './pointer/proximity-scale';
export { RepelText, repelTarget, type RepelTextProps } from './pointer/repel-text';
export {
  CSS_UNIT_LIMIT,
  ScrollRevealText,
  revealRange,
  unitLight,
  revealWindows,
  type ScrollRevealTextProps,
} from './pointer/scroll-reveal-text';
export {
  ImageText,
  type ImageTextFit,
  type ImageTextMedia,
  type ImageTextProps,
} from './pointer/image-text';

/* ---------- phase 4 · batch 6: hover ---------- */
export { type HoverBaseProps, type HoverElement } from './hover/shared';
export { HoverLift, type HoverLiftProps } from './hover/hover-lift';
export { ShineSweep, type ShineSweepProps } from './hover/shine-sweep';
export { ImageZoom, type ImageZoomProps, type ZoomOrigin } from './hover/image-zoom';
export { GoldEdgeGlow, type GoldEdgeGlowProps } from './hover/gold-edge-glow';
export {
  UnderlineDraw,
  type UnderlineDrawProps,
  type UnderlineOrigin,
} from './hover/underline-draw';
export { FillSweep, type FillDirection, type FillSweepProps } from './hover/fill-sweep';
export {
  IconNudge,
  nudgeFrames,
  type IconNudgeProps,
  type NudgePreset,
  type NudgeTrigger,
} from './hover/icon-nudge';
export { TextRoll, type TextRollDirection, type TextRollProps } from './hover/text-roll';
export { BorderFlow, flowGradient, type BorderFlowProps } from './hover/border-flow';
export { HoverHighlight, type HoverHighlightProps } from './hover/hover-highlight';
export {
  itemIndexOf,
  pillInsets,
  pillTarget,
  type Box as HighlightBox,
  type Insets as HighlightInsets,
  type Padding as HighlightPadding,
} from './hover/highlight-math';

/* ---------- phase 4 · batch 7: pointer-following hover ---------- */
export {
  entrySide,
  magnetPull,
  sideVector,
  stackPose,
  tiltAngles,
  type Side,
  type StackLayout,
  type StackOptions,
  type StackPose,
} from './follow/math';
export { Tilt3D, type Tilt3DLayerProps, type Tilt3DProps } from './follow/tilt-3d';
export { Magnetic, type MagneticProps } from './follow/magnetic';
export { Spotlight, type SpotlightProps } from './follow/spotlight';
export { Magnifier, type MagnifierProps } from './follow/magnifier';
export {
  FlipCard,
  flipTurn,
  type FlipAxis,
  type FlipCardProps,
  type FlipDirection,
  type FlipTrigger,
} from './follow/flip-card';
export { HoverReveal, type HoverRevealProps, type RevealDirection } from './follow/hover-reveal';
export { CardStack, type CardStackProps } from './follow/card-stack';
export { HoverRipple, type HoverRippleProps, type RippleOn } from './follow/hover-ripple';

/* ---------- phase 4 · batch 8: backgrounds and scroll ---------- */
export { type BackgroundBaseProps, type BackgroundElement } from './background/shared';
export { GoldAura, type GoldAuraProps } from './background/gold-aura';
export { PaperGrain, type GrainBlend, type PaperGrainProps } from './background/paper-grain';
export {
  DotGrid,
  gridFade,
  gridTile,
  type DotGridProps,
  type DotGridVariant,
} from './background/dot-grid';
export { ClickRipple, type ClickRippleProps } from './background/click-ripple';
export {
  marqueePlan,
  parallaxShift,
  revealDelays,
  viewProgress,
  type MarqueePlan,
} from './scroll/math';
export { Marquee, type MarqueeDirection, type MarqueeProps } from './scroll/marquee';
export { ScrollReveal, type RevealVariant, type ScrollRevealProps } from './scroll/scroll-reveal';
export { Parallax, type ParallaxLayerProps, type ParallaxProps } from './scroll/parallax';
