/** Shared look for text fields: a sunken well with a hairline, gold halo on focus. */
export const fieldBase = [
  'box-border w-full min-w-0 appearance-none rounded-control border-0 bg-field font-aui text-[13px] text-fg outline-none',
  'shadow-field transition-shadow duration-180 ease-smooth',
  'placeholder:text-fg-faint',
  'hover:shadow-field-hover focus:shadow-field-focus focus-visible:shadow-field-focus',
  'aria-invalid:shadow-field-invalid aria-invalid:focus:shadow-field-invalid',
  'disabled:cursor-not-allowed disabled:opacity-50 read-only:hover:shadow-field',
  'motion-reduce:transition-none',
].join(' ');
