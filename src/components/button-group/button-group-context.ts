import * as React from 'react';

export type ButtonGroupVariant = 'surface' | 'soft';
export type ButtonGroupOrientation = 'horizontal' | 'vertical';

export interface ButtonGroupContextValue {
  variant: ButtonGroupVariant;
  orientation: ButtonGroupOrientation;
}

/** Set by ButtonGroup; Button reads it to drop its own fill and radius and take the group's. */
export const ButtonGroupContext = React.createContext<ButtonGroupContextValue | null>(null);

/*
 * Classes for a Button inside a group. They are utilities (merged with cn), so they win
 * over the Button's own variant classes. Selected look: aria-pressed="true" or
 * data-state="on" draws a gold line along the bottom edge.
 */
const selected = [
  'aria-pressed:text-ink data-[state=on]:text-ink',
  'aria-pressed:bg-linear-to-b aria-pressed:from-surface aria-pressed:to-surface-2',
  'data-[state=on]:bg-linear-to-b data-[state=on]:from-surface data-[state=on]:to-surface-2',
  'aria-pressed:shadow-[inset_0_-2px_0_var(--color-gold)] data-[state=on]:shadow-[inset_0_-2px_0_var(--color-gold)]',
];

export const buttonGroupItemClass: Record<ButtonGroupVariant, string[]> = {
  surface: [
    'rounded-none bg-surface text-fg-muted shadow-none',
    'hover:bg-surface-2 hover:text-fg',
    ...selected,
  ],
  soft: [
    'rounded-none bg-soft text-soft-fg shadow-none inset-shadow-none',
    'hover:bg-soft-hover',
    'aria-pressed:bg-soft-hover data-[state=on]:bg-soft-hover',
    'aria-pressed:shadow-[inset_0_-2px_0_var(--color-gold)] data-[state=on]:shadow-[inset_0_-2px_0_var(--color-gold)]',
  ],
};

/** Outer corners for the soft group, whose items are separate pills. */
export const buttonGroupSoftCorners: Record<ButtonGroupOrientation, string> = {
  horizontal: 'first:rounded-l-control last:rounded-r-control',
  vertical: 'first:rounded-t-control last:rounded-b-control',
};
