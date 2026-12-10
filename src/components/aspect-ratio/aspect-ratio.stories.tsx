import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useId, useRef, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { cn } from '../../lib/cn';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Seg, StageBox } from '../../showcase/layout-kit';
import { AspectRatio } from './aspect-ratio';

type Ratio = '1/1' | '4/3' | '16/9' | '21/9' | '3/4';
type Args = { ratio: Ratio; fit: 'cover' | 'contain'; animate: boolean };

const meta = {
  title: 'Components/AspectRatio',
  args: { ratio: '16/9', fit: 'cover', animate: true },
  argTypes: {
    ratio: { control: 'inline-radio', options: ['1/1', '4/3', '16/9', '21/9', '3/4'] },
    fit: { control: 'inline-radio', options: ['cover', 'contain'] },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

/** The prototype's golden landscape (inline SVG, so it scales). */
function Scene({ fit }: { fit: 'cover' | 'contain' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 300 200"
      preserveAspectRatio={fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet'}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={`${id}sky`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFF4D6" />
          <stop offset="1" stopColor="#F3D88E" />
        </linearGradient>
        <linearGradient id={`${id}m1`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#E8BC55" />
          <stop offset="1" stopColor="#9A6B12" />
        </linearGradient>
        <linearGradient id={`${id}m2`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#C99426" />
          <stop offset="1" stopColor="#6E4A08" />
        </linearGradient>
        <radialGradient id={`${id}sun`} cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#FFFBEA" />
          <stop offset=".55" stopColor="#F6D77E" />
          <stop offset="1" stopColor="#E0A93A" />
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill={`url(#${id}sky)`} />
      <circle cx="214" cy="62" r="26" fill={`url(#${id}sun)`} />
      <path
        d="M0 150 L60 92 L104 128 L160 70 L222 136 L262 108 L300 140 V200 H0z"
        fill={`url(#${id}m1)`}
      />
      <path
        d="M0 172 L46 140 L96 166 L150 124 L210 170 L256 148 L300 168 V200 H0z"
        fill={`url(#${id}m2)`}
      />
      <path d="M150 124 L160 70 L166 92 Z" fill="#FFF3CF" opacity=".55" />
      <rect x="0" y="188" width="300" height="12" fill="#5A3C06" opacity=".35" />
    </svg>
  );
}

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const [a = 16, b = 9] = args.ratio.split('/').map(Number);
  const q = a / b;
  const stage = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(360);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth - 24));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 206;
  const w = Math.min(W, H * q);
  return (
    <Cell
      n="04"
      title="比例框"
      en="AspectRatio"
      hint="不管放多宽，都保持固定比例，图片和视频不会被压扁。换比例时框弹性地伸缩过去；“裁切”铺满，“完整”留斜线边。"
    >
      <div ref={stage}>
        <StageBox className="grid h-[230px] place-items-center p-[12px]">
          <AspectRatio
            ratio={q}
            fit={args.fit}
            maxHeight={H}
            animate={args.animate}
            className="rounded-[10px] bg-surface-3 [background-image:repeating-linear-gradient(45deg,var(--aui-hatch)_0_3px,transparent_3px_10px)] shadow-elev-2"
          >
            {(['cover', 'contain'] as const).map((f) => (
              <div
                key={f}
                className={cn(
                  'absolute inset-0 transition-opacity duration-350 ease-smooth',
                  args.fit === f ? 'opacity-100' : 'opacity-0',
                )}
              >
                <Scene fit={f} />
              </div>
            ))}
            <span className="absolute right-[8px] bottom-[8px] rounded-[5px] bg-(--aui-frost) px-[7px] py-[2px] font-aui-mono text-[10.5px] font-semibold text-fg nums backdrop-blur-[6px]">
              {a}:{b} · {Math.round(w)}×{Math.round(w / q)}
            </span>
          </AspectRatio>
        </StageBox>
      </div>
      <Controls>
        <Ctl label="比例">
          <Seg
            label="比例"
            value={args.ratio}
            options={[
              ['1/1', '1:1'],
              ['4/3', '4:3'],
              ['16/9', '16:9'],
              ['21/9', '21:9'],
              ['3/4', '3:4'],
            ]}
            onChange={(ratio) => set({ ratio })}
          />
        </Ctl>
        <Ctl label="填充">
          <Seg
            label="填充"
            value={args.fit}
            options={[
              ['cover', '裁切'],
              ['contain', '完整'],
            ]}
            onChange={(fit) => set({ fit })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>AspectRatio</i> ratio={'{'}
        <b>
          {a} / {b}
        </b>
        {'}'} fit=<b>&quot;{args.fit}&quot;</b>&gt; &lt;img /&gt;
      </Code>
    </Cell>
  );
}

export const Playground: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

export const LightAndDark: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Themes>{() => <Demo args={args} set={update} />}</Themes>;
  },
};
