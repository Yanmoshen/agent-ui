import * as React from 'react';
import { cn } from '../../lib/cn';
import { graphemes, textOf } from '../entrance/split';
import { fxVars, type TextEffectElement } from '../text/shared';
import { ms } from './shared';

export type TextRollDirection = 'up' | 'down';

export interface TextRollProps extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** The label: a string, or inline children whose text is used. */
  children?: React.ReactNode;
  /** The text that rolls in. Default the same label. */
  alt?: string;
  /** Delay between characters, ms; 0 rolls the whole label at once. Default 18. */
  stagger?: number;
  /** Duration of each character's roll, ms. Default 420. */
  duration?: number;
  /** `up`: the label leaves upward and the new one comes from below. Default `up`. */
  direction?: TextRollDirection;
  /** Colour of the incoming text. Default the label's colour. */
  altColor?: string;
  /**
   * `parent`: also rolls when the nearest link, button, `[role=button]`,
   * `[data-fx-hover-group]` or hover effect around it is hovered or focused (a label inside
   * a button). `self`: only when the text itself is. Default `parent`.
   */
  trigger?: 'parent' | 'self';
}

function Row({ chars, className }: { chars: string[]; className: string }) {
  return (
    <span className={cn('aui-fx-roll-row', className)}>
      {chars.map((c, i) => (
        <span key={i} className="aui-fx-roll-c" style={{ '--i': i } as React.CSSProperties}>
          {c}
        </span>
      ))}
    </span>
  );
}

/**
 * 文字上滑换字 — on hover the label slides up out of its line and the same text (or `alt`)
 * rolls in from below, character by character with an optional stagger; on leave it rolls
 * back. Both rows share one grid cell, so the box fits the wider one and nothing around it
 * shifts. Screen readers read the label once. Under reduced motion the rows cross-fade.
 */
export const TextRoll = React.forwardRef<HTMLElement, TextRollProps>(
  (
    {
      as,
      alt,
      stagger = 18,
      duration = 420,
      direction = 'up',
      altColor,
      trigger = 'parent',
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const text = textOf(children);
    const a = React.useMemo(() => graphemes(text), [text]);
    const b = React.useMemo(() => graphemes(alt ?? text), [alt, text]);
    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-hov aui-fx-roll', className)}
        data-dir={direction}
        data-group={trigger === 'parent' ? '' : undefined}
        style={fxVars(
          {
            '--fx-dur': ms(duration),
            '--fx-stagger': ms(stagger),
            '--fx-alt-color': altColor,
          },
          style,
        )}
        {...props}
      >
        <span className="aui-fx-sr">{text}</span>
        <span className="aui-fx-roll-stack" aria-hidden="true">
          <Row chars={a} className="aui-fx-roll-a" />
          <Row chars={b} className="aui-fx-roll-b" />
        </span>
      </Comp>
    );
  },
);
TextRoll.displayName = 'TextRoll';
