import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { HoverStages, btn } from '../../showcase/hover-kit';
import { Spotlight, type SpotlightProps } from './spotlight';

const meta = {
  title: 'Effects/HoverPointer/Spotlight',
  component: Spotlight,
  parameters: {
    docs: {
      description: {
        component:
          '聚光灯：一束柔和的金色光跟着鼠标在一张卡片或一整组卡片上移动。整组只有一束光：它照亮每张卡片的表面（在内容下面），在靠近时点亮卡片的边缘，卡片之间的页面也微微发亮。光稍稍滞后于鼠标，淡入淡出。键盘聚焦某张卡片时，光落在那张卡片中央；触屏按住时出现、松开后淡出。',
      },
    },
  },
  args: { radius: 240, intensity: 0.7, rim: true, rimWidth: 1.5, floor: 0.5, smoothing: 0.22 },
  argTypes: {
    radius: range(40, 600, 5),
    intensity: range(0, 1, 0.05),
    color,
    rim: { control: 'boolean' },
    rimWidth: range(0.5, 6, 0.5),
    floor: range(0, 1, 0.05),
    smoothing: range(0, 1, 0.01),
    as: { control: false },
    itemSelector: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标移到卡片组上来回移动：一束光跨过所有卡片，靠近哪张，哪张的边缘就亮起来。
      </PointerHint>
      <HoverStages>
        {() => (
          <Spotlight
            {...args}
            className="grid w-full max-w-[420px] grid-cols-2 gap-[12px] rounded-[18px] p-[6px]"
          >
            {(
              [
                ['冷萃', '12 小时低温萃取'],
                ['手冲', '单一产区 · 浅烘'],
                ['拿铁', '燕麦奶可选'],
                ['金箔', '限定 · 食用金箔'],
              ] as const
            ).map(([t, d]) => (
              <a
                key={t}
                href="#spot"
                onClick={(e) => e.preventDefault()}
                className="block rounded-[14px] bg-surface px-[14px] py-[16px] text-fg no-underline shadow-elev-1 outline-none focus-visible:shadow-[0_0_0_3px_var(--color-focus)]"
              >
                <div className="text-[15px] font-[700]">{t}</div>
                <div className="mt-[4px] text-[12px] text-fg-muted">{d}</div>
              </a>
            ))}
          </Spotlight>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<SpotlightProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A pricing card on its own and a feature grid sharing one light. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="价格卡片 · 单张">
              <Spotlight radius={200} intensity={0.85} className="rounded-[20px]">
                <div className="w-[240px] rounded-[20px] bg-linear-to-b from-surface to-surface-tint px-[20px] py-[18px] shadow-elev-1">
                  <div className="text-[12px] font-[650] text-ink">专业版</div>
                  <div className="mt-[6px] text-[30px] font-[800] nums">
                    ¥ 98<span className="text-[13px] font-[550] text-fg-muted"> / 月</span>
                  </div>
                  <ul className="m-0 mt-[10px] list-none p-0 text-[12.5px] leading-[1.9] text-fg-muted">
                    <li>无限项目与成员</li>
                    <li>优先客服 · 7×24</li>
                    <li>专属金色主题</li>
                  </ul>
                  <button type="button" className={`${btn.base} ${btn.solid} mt-[12px] w-full`}>
                    立即升级
                  </button>
                </div>
              </Spotlight>
            </Example>
            <Example label="功能宫格 · 一束光 · 不要边缘光">
              <Spotlight
                rim={false}
                radius={160}
                className="grid grid-cols-3 gap-[8px] rounded-[16px]"
              >
                {['同步', '加密', '备份', '分享', '历史', '团队'].map((t) => (
                  <div
                    key={t}
                    className="grid h-[64px] w-[84px] place-items-center rounded-[12px] bg-surface-2 text-[13px] font-[650]"
                  >
                    {t}
                  </div>
                ))}
              </Spotlight>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
