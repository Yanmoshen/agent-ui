import * as React from 'react';
import { cn } from '../../lib/cn';

export interface MedalProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Defaults to gold. */
  tone?: 'gold' | 'silver' | 'bronze';
  /** Disc diameter in px. Defaults to 64. */
  size?: number;
  /** Emblem in the centre. Defaults to a star. */
  icon?: React.ReactNode;
  /** Caption under the ribbon, e.g. "1st place". */
  children?: React.ReactNode;
  /** Accessible name when there is no caption (makes the medal an image). */
  label?: string;
}

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
  </svg>
);

/** A struck medal with a ribbon. On hover it turns in 3D and a glint sweeps across it. */
export const Medal = React.forwardRef<HTMLDivElement, MedalProps>(
  ({ tone = 'gold', size = 64, icon, children, label, className, style, ...props }, ref) => (
    <div
      ref={ref}
      data-tone={tone}
      role={label && !children ? 'img' : undefined}
      aria-label={label && !children ? label : undefined}
      className={cn('aui-medal', className)}
      style={{ '--aui-medal-size': `${size}px`, ...style } as React.CSSProperties}
      {...props}
    >
      <div className="aui-medal-disc" aria-hidden="true">
        {icon ?? <Star />}
      </div>
      <div className="aui-medal-ribbon" aria-hidden="true" />
      {children != null ? <span className="aui-medal-caption">{children}</span> : null}
    </div>
  ),
);
Medal.displayName = 'Medal';
