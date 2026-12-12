/*
 * SVG filters for pressed (deboss) and raised (emboss) text. They are built from the
 * glyph alpha alone, so they work on solid text and on foil clipped to the text alike.
 * Colours come from CSS custom properties (flood-color), so the theme can change them.
 * The filters are static: nothing here repaints per frame.
 */
import { angleVector } from './shared';

const r = (n: number) => Math.round(n * 100) / 100;

const svgStyle = {
  position: 'absolute',
  width: 0,
  height: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
} as const;

/** Pressed in: shadow inside the light-side edges, a light lip outside the far edges. */
export function DebossFilter({
  id,
  depth,
  lightAngle,
  blur,
}: {
  id: string;
  depth: number;
  lightAngle: number;
  blur: number;
}) {
  const l = angleVector(lightAngle);
  // shift away from the light
  const sx = r(-l.x * depth);
  const sy = r(-l.y * depth);
  return (
    <svg aria-hidden="true" focusable="false" style={svgStyle}>
      <filter id={id} x="-15%" y="-25%" width="130%" height="150%" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dx={sx} dy={sy} result="away" />
        <feGaussianBlur in="away" stdDeviation={r(blur)} result="awayBlur" />
        <feComposite in="SourceAlpha" in2="awayBlur" operator="out" result="innerEdge" />
        <feFlood className="aui-fx-flood-shade" result="shadeColor" />
        <feComposite in="shadeColor" in2="innerEdge" operator="in" result="inner" />
        <feOffset in="SourceAlpha" dx={r(sx * 0.6)} dy={r(sy * 0.6)} result="lipShift" />
        <feComposite in="lipShift" in2="SourceAlpha" operator="out" result="lipEdge" />
        <feGaussianBlur in="lipEdge" stdDeviation={r(Math.max(0.3, blur * 0.3))} result="lipBlur" />
        <feFlood className="aui-fx-flood-light" result="lightColor" />
        <feComposite in="lightColor" in2="lipBlur" operator="in" result="lip" />
        <feMerge>
          <feMergeNode in="lip" />
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="inner" />
        </feMerge>
      </filter>
    </svg>
  );
}

/** Raised: light on the edges facing the light, shade on the far edges, a soft drop shadow. */
export function EmbossFilter({
  id,
  height,
  lightAngle,
  blur,
}: {
  id: string;
  height: number;
  lightAngle: number;
  blur: number;
}) {
  const l = angleVector(lightAngle);
  const tx = r(l.x * height); // toward the light
  const ty = r(l.y * height);
  return (
    <svg aria-hidden="true" focusable="false" style={svgStyle}>
      <filter id={id} x="-15%" y="-25%" width="130%" height="150%" colorInterpolationFilters="sRGB">
        {/* bevel light: glyph minus a copy shifted away from the light */}
        <feOffset in="SourceAlpha" dx={-tx} dy={-ty} result="away" />
        <feGaussianBlur in="away" stdDeviation={r(blur)} result="awayBlur" />
        <feComposite in="SourceAlpha" in2="awayBlur" operator="out" result="litEdge" />
        <feFlood className="aui-fx-flood-light" result="lightColor" />
        <feComposite in="lightColor" in2="litEdge" operator="in" result="lit" />
        {/* bevel shade: glyph minus a copy shifted toward the light */}
        <feOffset in="SourceAlpha" dx={tx} dy={ty} result="toward" />
        <feGaussianBlur in="toward" stdDeviation={r(blur)} result="towardBlur" />
        <feComposite in="SourceAlpha" in2="towardBlur" operator="out" result="shadeEdge" />
        <feFlood className="aui-fx-flood-shade" result="shadeColor" />
        <feComposite in="shadeColor" in2="shadeEdge" operator="in" result="shade" />
        {/* drop shadow below the relief */}
        <feOffset in="SourceAlpha" dx={r(-tx * 1.4)} dy={r(-ty * 1.4)} result="dropShift" />
        <feGaussianBlur
          in="dropShift"
          stdDeviation={r(Math.max(0.5, height * 0.9))}
          result="dropBlur"
        />
        <feFlood className="aui-fx-flood-drop" result="dropColor" />
        <feComposite in="dropColor" in2="dropBlur" operator="in" result="drop" />
        <feMerge>
          <feMergeNode in="drop" />
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="lit" />
          <feMergeNode in="shade" />
        </feMerge>
      </filter>
    </svg>
  );
}
