import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, SceneThemes, range } from '../../showcase/effects-kit';
import { HoverSplash } from './hover-splash';

const meta = {
  title: 'Effects/Particles/HoverSplash',
  component: HoverSplash,
  parameters: {
    docs: {
      description: {
        component:
          '金粉溅起：鼠标移进卡片时，进来的那条边先亮起一道边光，卡片里从这一侧扫过一层暖光，同时从这条边溅起一小撮金粉、碎金和闪光。HoverSplash 本身就是卡片（或用 asChild 套在你的卡片上）。',
      },
    },
  },
  args: { count: 22, power: 5, maxParticles: 200 },
  argTypes: {
    count: range(6, 60, 1),
    power: range(2, 12, 1),
    maxParticles: range(50, 600, 10),
    asChild: { control: false },
  },
  render: (args) => (
    <SceneThemes>
      {() => (
        <div className="fx-stage">
          <div className="flex gap-[12px] px-[12px]">
            {['方案 A', '方案 B', '方案 C'].map((s) => (
              <HoverSplash key={s} {...args} className="fx-card">
                {s}
              </HoverSplash>
            ))}
          </div>
        </div>
      )}
    </SceneThemes>
  ),
} satisfies Meta<typeof HoverSplash>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Pricing plans, a gallery tile (asChild on a link) and a setting row. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="套餐选择">
            <div className="flex gap-[10px]">
              {[
                ['基础', '¥0'],
                ['专业', '¥98'],
                ['团队', '¥298'],
              ].map(([n, p]) => (
                <HoverSplash
                  key={n}
                  className="flex w-[96px] flex-col items-center gap-[4px] rounded-card bg-surface py-[14px] shadow-elev-1"
                >
                  <span className="text-[12px] text-fg-muted">{n}</span>
                  <span className="text-[20px] font-[800] text-ink">{p}</span>
                </HoverSplash>
              ))}
            </div>
          </Example>
          <Example label="作品卡片 · asChild 链接">
            <HoverSplash asChild count={30}>
              <a
                href="#gallery"
                onClick={(e) => e.preventDefault()}
                className="block w-[220px] rounded-card bg-linear-to-br from-[#2A251B] to-[#12100C] p-[16px] text-[#F3D58A] no-underline"
              >
                <div className="text-[15px] font-[700]">流金岁月</div>
                <div className="text-[12px] opacity-70">查看作品 →</div>
              </a>
            </HoverSplash>
          </Example>
          <Example label="设置项 · 轻">
            <HoverSplash
              count={10}
              power={3}
              className="flex w-[280px] items-center justify-between rounded-control bg-surface-2 px-[12px] py-[10px] text-[13px]"
            >
              <span>高级主题</span>
              <span className="text-ink">已开启</span>
            </HoverSplash>
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
