import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['control', 'card'],
      shadow: [
        'elev-1',
        'elev-2',
        'elev-3',
        'overlay',
        'btn',
        'btn-hover',
        'btn-active',
        'inset',
        'field',
        'field-hover',
        'field-focus',
        'field-invalid',
        'toast',
      ],
      'inset-shadow': ['highlight', 'highlight-soft', 'foil'],
      ease: ['smooth', 'spring'],
      animate: ['ping-gold', 'breathe', 'spin-soft', 'toast-in', 'toast-out', 'toast-swipe-out'],
      font: ['aui', 'aui-mono'],
    },
  },
});

/** Merge class names: clsx for conditionals, tailwind-merge so later classes win. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
