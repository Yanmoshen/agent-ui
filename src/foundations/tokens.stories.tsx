import type { Meta, StoryObj } from '@storybook/react-vite';
import { cn } from '../lib/cn';

const meta = {
  title: 'Foundations/Tokens',
  parameters: { layout: 'padded' },
  tags: ['!autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const groups: { title: string; tokens: string[] }[] = [
  { title: 'Gold', tokens: ['gold', 'gold-deep', 'gold-light', 'on-gold', 'ink'] },
  {
    title: 'Neutrals',
    tokens: [
      'page',
      'surface',
      'surface-tint',
      'surface-2',
      'field',
      'fg',
      'fg-muted',
      'fg-faint',
      'hair',
      'hair-strong',
    ],
  },
  { title: 'Gold tints', tokens: ['soft', 'soft-hover', 'soft-fg', 'focus', 'glow'] },
  {
    title: 'Status',
    tokens: [
      'success',
      'success-bg',
      'warning',
      'warning-bg',
      'danger',
      'danger-bg',
      'info',
      'info-bg',
    ],
  },
];

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-3">
    <h2 className="m-0 text-xs font-semibold tracking-[0.04em] text-fg-faint uppercase">{title}</h2>
    {children}
  </section>
);

export const Tokens: Story = {
  render: () => (
    <div className="flex flex-col gap-8 font-aui text-[13px] text-fg">
      {groups.map((g) => (
        <Section key={g.title} title={g.title}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
            {g.tokens.map((t) => (
              <div key={t} className="flex flex-col gap-1.5">
                <span
                  className="h-12 rounded-control shadow-[inset_0_0_0_1px_var(--color-hair)]"
                  style={{ background: `var(--color-${t})` }}
                />
                <code className="text-xs text-fg-muted">{t}</code>
              </div>
            ))}
          </div>
        </Section>
      ))}

      <Section title="Foil utilities">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-12 w-32 place-items-center rounded-control bg-foil font-semibold text-on-gold shadow-btn">
            bg-foil
          </span>
          <span className="sheen grid h-12 w-32 place-items-center rounded-control bg-foil font-semibold text-on-gold shadow-btn">
            sheen (hover)
          </span>
          <span className="text-foil text-2xl font-bold">text-foil</span>
          <span className="h-2 w-40 overflow-hidden rounded-full bg-surface-2 shadow-inset">
            <i className="sheen-loop block h-full w-2/3 bg-foil" />
          </span>
          <span className="text-2xl font-semibold nums">1,234.56 · nums</span>
        </div>
      </Section>

      <Section title="Elevation & inset">
        <div className="flex flex-wrap gap-5">
          {[
            'shadow-elev-1',
            'shadow-elev-2',
            'shadow-elev-3',
            'shadow-inset',
            'shadow-field',
            'shadow-btn',
          ].map((s) => (
            <div
              key={s}
              className={cn(
                'grid h-20 w-36 place-items-center rounded-card text-xs text-fg-muted',
                s === 'shadow-inset'
                  ? 'bg-surface-2'
                  : s === 'shadow-btn'
                    ? 'bg-foil text-on-gold'
                    : 'bg-surface',
                s,
              )}
            >
              {s}
            </div>
          ))}
          <div className="grid h-20 w-36 place-items-center rounded-card surface-card text-xs text-fg-muted">
            surface-card
          </div>
        </div>
      </Section>

      <Section title="Radius">
        <div className="flex gap-5">
          <div className="grid h-16 w-32 place-items-center rounded-control bg-surface text-xs text-fg-muted shadow-elev-1">
            rounded-control · 8px
          </div>
          <div className="grid h-16 w-32 place-items-center rounded-card bg-surface text-xs text-fg-muted shadow-elev-1">
            rounded-card · 12px
          </div>
        </div>
      </Section>
    </div>
  ),
};
