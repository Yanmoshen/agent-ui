import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  containerRules,
  defaultBreakpoints,
  mergeBreakpoints,
  px,
  responsiveVars,
  sameBreakpoints,
  useScopeClass,
  type Breakpoints,
  type Responsive,
} from '../../lib/responsive';

export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Maximum content width: `sm` 480, `md` 640, `lg` 860, `xl` 1120 (the `--aui-container-*`
   * tokens), `full` for none, or any px / CSS length. Defaults to `lg`.
   */
  size?: ContainerSize | number | (string & {});
  /**
   * Inline padding on both sides (px or a CSS length), or one per breakpoint of the
   * surrounding width (`{ base: 16, md: 24, lg: 40 }`). Defaults to 24.
   */
  padding?: Responsive<number | string>;
  /** Widths (px) where the padding's `sm`, `md` and `lg` start. Defaults to 480 / 640 / 860. */
  breakpoints?: Partial<Breakpoints>;
  /** The element to render. Defaults to `div`. */
  as?: 'div' | 'main' | 'section' | 'article' | 'header' | 'footer';
}

const named = ['sm', 'md', 'lg', 'xl'];

/**
 * Keeps content from stretching too wide: a centered box with a maximum width and side
 * padding. The max width eases when `size` changes.
 */
export const Container = React.forwardRef<HTMLDivElement, ContainerProps>(
  (
    { size = 'lg', padding = 24, breakpoints, as: Comp = 'div', className, style, ...props },
    ref,
  ) => {
    const bps = mergeBreakpoints(breakpoints);
    const custom = !sameBreakpoints(bps, defaultBreakpoints);
    const scope = useScopeClass('aui-container');
    const max =
      size === 'full'
        ? 'none'
        : typeof size === 'number'
          ? `${size}px`
          : named.includes(size)
            ? `var(--aui-container-${size})`
            : size;
    const vars = {
      '--aui-container-max': max,
      ...responsiveVars('aui-container-pad', padding, 24, px),
    };
    return (
      <div className={cn('aui-container-cq', custom && scope)}>
        {custom ? (
          <style>
            {containerRules(scope, 'aui-container', bps, [
              { selector: ' > .aui-container', vars: ['aui-container-pad'] },
            ])}
          </style>
        ) : null}
        <Comp
          ref={ref}
          data-size={typeof size === 'string' ? size : undefined}
          className={cn('aui-container', className)}
          style={{ ...vars, ...style } as React.CSSProperties}
          {...props}
        />
      </div>
    );
  },
);
Container.displayName = 'Container';
