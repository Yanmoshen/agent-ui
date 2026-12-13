import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, ArrowUpRight, Bell, Copy, Heart, Settings } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { HoverStages, btn } from '../../showcase/hover-kit';
import { IconNudge, type IconNudgeProps, type NudgePreset } from './icon-nudge';

const ICONS: Record<NudgePreset, React.ReactNode> = {
  arrow: <ArrowRight />,
  bell: <Bell />,
  gear: <Settings />,
  heart: <Heart />,
  copy: <Copy />,
};
const LABEL: Record<NudgePreset, string> = {
  arrow: '继续',
  bell: '通知',
  gear: '设置',
  heart: '收藏',
  copy: '复制链接',
};

const meta = {
  title: 'Effects/Hover/IconNudge',
  component: IconNudge,
  parameters: {
    docs: {
      description: {
        component:
          '图标微动：悬停按钮时，里面的图标做一个有意义的小动作——箭头滑出再从另一边回来、铃铛摇一摇、齿轮转一下（离开时转回去）、爱心跳两下并泛起金色光晕、复制图标弹一下；也可以传自己的 keyframes。一次性动作总会播完，不会被快速移开打断。',
      },
    },
  },
  args: { preset: 'arrow', distance: 5, scale: 1.22, trigger: 'parent' },
  argTypes: {
    preset: { control: 'inline-radio', options: ['arrow', 'bell', 'gear', 'heart', 'copy'] },
    distance: range(0, 16, 0.5),
    angle: range(-180, 180, 1),
    scale: range(1, 1.6, 0.01),
    duration: range(150, 2000, 10),
    trigger: { control: 'inline-radio', options: ['parent', 'self'] },
    keyframes: { control: 'object' },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移到按钮上：图标做一个小动作。换个 preset 试试。</PointerHint>
      <HoverStages>
        {() => (
          <button type="button" className={`${btn.base} ${btn.soft} h-[44px] px-[20px]`}>
            <IconNudge {...args}>{ICONS[args.preset ?? 'arrow']}</IconNudge>
            {LABEL[args.preset ?? 'arrow']}
          </button>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<IconNudgeProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Every preset in a button, icon-only buttons and an external link. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到每个按钮上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="主按钮 · 箭头">
              <button type="button" className={`${btn.base} ${btn.solid}`}>
                开始使用
                <IconNudge>
                  <ArrowRight />
                </IconNudge>
              </button>
            </Example>
            <Example label="图标按钮 · 铃铛 / 齿轮 / 爱心 / 复制">
              <div className="flex gap-[8px]">
                {(['bell', 'gear', 'heart', 'copy'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-label={LABEL[p]}
                    className={`${btn.base} ${btn.soft} w-[38px] px-0`}
                  >
                    <IconNudge preset={p}>{ICONS[p]}</IconNudge>
                  </button>
                ))}
              </div>
            </Example>
            <Example label="外部链接 · 箭头朝右上">
              <a
                href="#ext"
                className="inline-flex items-center gap-[4px] text-[14px] font-[600] text-ink no-underline"
                onClick={(e) => e.preventDefault()}
              >
                在新窗口打开文档
                <IconNudge angle={-45} distance={4}>
                  <ArrowUpRight className="size-[15px]" />
                </IconNudge>
              </a>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
