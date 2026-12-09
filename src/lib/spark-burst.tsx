import * as React from 'react';

export interface SparkBurstProps {
  /** Bump this number to fire a burst; 0 renders nothing. */
  trigger: number;
  /** Number of sparks. Defaults to 8. */
  count?: number;
  /** Colours, cycled through. Defaults to the gold foil tones. */
  colors?: readonly string[];
  /** Flight distance in px. Defaults to 16–26. */
  distance?: readonly [number, number];
}

const GOLD = ['#E8BC55', '#F3D58A', '#C99426'] as const;

/**
 * A one-shot burst of small dots flying out from the centre of the nearest positioned
 * ancestor. Pure CSS: each burst mounts fresh spans whose animation runs once and ends
 * invisible, so nothing keeps animating afterwards. Decorative and hidden from assistive
 * tech; hidden entirely under prefers-reduced-motion.
 */
export function SparkBurst({
  trigger,
  count = 8,
  colors = GOLD,
  distance = [16, 26],
}: SparkBurstProps) {
  if (!trigger) return null;
  const [near, far] = distance;
  const sparks = Array.from({ length: count }, (_, i) => {
    // deterministic jitter so the burst looks hand-scattered but renders the same every time
    const j = ((i * 37 + trigger * 13) % 10) / 10;
    const a = (i / count) * Math.PI * 2 + j * 0.4;
    const d = near + j * (far - near);
    return (
      <i
        key={i}
        className="aui-spark"
        style={
          {
            '--aui-spark-x': `${(Math.cos(a) * d).toFixed(1)}px`,
            '--aui-spark-y': `${(Math.sin(a) * d).toFixed(1)}px`,
            '--aui-spark-color': colors[i % colors.length],
          } as React.CSSProperties
        }
      />
    );
  });
  return (
    <span key={trigger} aria-hidden="true" className="aui-sparks" data-slot="sparks">
      {sparks}
    </span>
  );
}
