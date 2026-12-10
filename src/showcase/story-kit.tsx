/*
 * Story helpers shared by the component stories (not part of the library).
 * `Cell` is the prototype's demo card; `Themes` shows the same demo on a light and a dark
 * stage side by side, whatever the toolbar theme is.
 */
import { cn } from '../lib/cn';

export function Cell({
  n,
  title,
  en,
  hint,
  children,
  className,
}: {
  n?: string;
  title?: string;
  en?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'relative max-w-[420px] min-w-0 rounded-card bg-linear-to-b from-surface to-surface-tint px-[16px] pt-[14px] pb-[18px] font-aui text-[14px] leading-[1.6] text-fg shadow-elev-1',
        className,
      )}
    >
      {title ? (
        <h3 className="m-0 mb-[2px] flex items-baseline gap-[8px] text-[13.5px] font-[650]">
          {n ? (
            <span className="rounded-[5px] bg-soft px-[5px] py-[3px] font-aui-mono text-[11px] leading-none font-semibold text-ink">
              {n}
            </span>
          ) : null}
          {title}
          {en ? <span className="text-[11.5px] font-medium text-fg-faint">{en}</span> : null}
        </h3>
      ) : null}
      {hint ? <p className="m-0 mb-[14px] text-[12px]/[1.6] text-fg-muted">{hint}</p> : null}
      {children}
    </section>
  );
}

export const Row = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('flex flex-wrap items-center gap-[10px] [&+&]:mt-[12px]', className)}>
    {children}
  </div>
);

export const Lab = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-[6px] -mb-[4px] w-full text-[11px] text-fg-faint">{children}</span>
);

export function Stage({
  theme,
  children,
  className,
}: {
  theme: 'light' | 'dark';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-theme={theme}
      className={cn(
        theme,
        'flex min-w-0 flex-col gap-[12px] rounded-card bg-page p-[16px] text-fg shadow-[inset_0_0_0_1px_var(--color-hair)]',
        className,
      )}
    >
      <span className="text-[11px] text-fg-faint">{theme === 'dark' ? '暗色' : '亮色'}</span>
      {children}
    </div>
  );
}

/** The same demo on a light and a dark stage. */
export function Themes({ children }: { children: () => React.ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-[16px]">
      <Stage theme="light">{children()}</Stage>
      <Stage theme="dark">{children()}</Stage>
    </div>
  );
}
