import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useFlip } from '../../lib/flip';

export type StackDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type StackJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
/** The spacing scale (`--aui-space-*`): 4, 8, 12, 16, 24, 32 px. */
export type SpaceToken = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type StackGap = SpaceToken | number | (string & {});

const tokens: readonly string[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

/** A gap from the spacing scale, a number of px or any CSS length. */
export function gapValue(gap: StackGap): string {
  if (typeof gap === 'number') return `${gap}px`;
  if (tokens.includes(gap)) return `var(--aui-space-${gap})`;
  return gap;
}

type OwnProps = {
  /** Main axis. Defaults to `column`. */
  direction?: StackDirection;
  /** Space between items: a scale token (`xs`…`2xl`), px, or a CSS length. Defaults to `md` (12px). */
  gap?: StackGap;
  /** Cross-axis alignment. Defaults to `stretch`. */
  align?: StackAlign;
  /** Main-axis distribution. Defaults to `start`. */
  justify?: StackJustify;
  /** Let items wrap onto more lines. */
  wrap?: boolean;
  /**
   * A line between items: `true` for the built-in hairline (it sits in the middle of the gap
   * and takes no extra room), or your own node, placed between items like one more item.
   */
  divider?: boolean | React.ReactNode;
  /** Items glide to their new places when direction, align, justify or wrap change. Defaults to true. */
  animate?: boolean;
};

export type StackProps<E extends React.ElementType = 'div'> = OwnProps & {
  /** The element to render. Defaults to `div`. */
  as?: E;
} & Omit<React.ComponentPropsWithoutRef<E>, keyof OwnProps | 'as'>;

type StackComponent = (<E extends React.ElementType = 'div'>(
  props: StackProps<E> & { ref?: React.Ref<Element> },
) => React.ReactElement | null) & { displayName?: string };

const listTags = new Set(['ul', 'ol']);

function StackImpl(
  {
    as,
    direction = 'column',
    gap = 'md',
    align = 'stretch',
    justify = 'start',
    wrap = false,
    divider = false,
    animate = true,
    className,
    style,
    children,
    ...props
  }: StackProps<React.ElementType> & { className?: string; style?: React.CSSProperties },
  ref: React.Ref<Element>,
) {
  const Comp: React.ElementType = as ?? 'div';
  const inner = React.useRef<HTMLElement | null>(null);
  const composed = useComposedRefs(ref as React.Ref<HTMLElement>, inner);
  useFlip(inner, [direction, align, justify, wrap], { enabled: animate });

  let content: React.ReactNode = children;
  if (divider !== false && divider !== null && divider !== undefined) {
    const items = React.Children.toArray(children);
    const Sep: React.ElementType = typeof Comp === 'string' && listTags.has(Comp) ? 'li' : 'div';
    content = items.flatMap((child, i) =>
      i === 0
        ? [child]
        : [
            divider === true ? (
              <Sep
                key={`aui-stack-div-${i}`}
                role="separator"
                aria-orientation={direction.startsWith('row') ? 'vertical' : 'horizontal'}
                className="aui-stack-div"
              />
            ) : (
              <React.Fragment key={`aui-stack-div-${i}`}>{divider}</React.Fragment>
            ),
            child,
          ],
    );
  }

  return (
    <Comp
      ref={composed}
      data-direction={direction}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap ? '' : undefined}
      className={cn('aui-stack', className)}
      style={{ '--aui-stack-gap': gapValue(gap), ...style } as React.CSSProperties}
      {...props}
    >
      {content}
    </Comp>
  );
}

/**
 * Lays its children out in a row or a column with one gap, alignment and optional dividers.
 * When direction or alignment change, every item glides to its new place.
 */
export const Stack = React.forwardRef(StackImpl) as unknown as StackComponent;
Stack.displayName = 'Stack';

type PresetProps<E extends React.ElementType> = Omit<StackProps<E>, 'direction'> & {
  ref?: React.Ref<Element>;
};

/** A row Stack (items centered on the cross axis by default). */
export const HStack = React.forwardRef(function HStack(
  { align = 'center', ...props }: PresetProps<React.ElementType>,
  ref: React.Ref<Element>,
) {
  return <Stack ref={ref} direction="row" align={align} {...props} />;
}) as unknown as StackComponent;
HStack.displayName = 'HStack';

/** A column Stack. */
export const VStack = React.forwardRef(function VStack(
  props: PresetProps<React.ElementType>,
  ref: React.Ref<Element>,
) {
  return <Stack ref={ref} direction="column" {...props} />;
}) as unknown as StackComponent;
VStack.displayName = 'VStack';
