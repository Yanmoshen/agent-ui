import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import * as React from 'react';
import { Button } from '../../components/button/button';
import { Example, SceneReplay, SceneThemes, range } from '../../showcase/effects-kit';
import { DustText, type DustTextActions, type DustTextProps } from './dust-text';

type Args = DustTextProps & { text: string };

const meta = {
  title: 'Effects/Particles/DustText',
  component: DustText,
  parameters: {
    docs: {
      description: {
        component:
          '金粉聚字：金粉从四周旋转着飞来聚成字，飞行时带一小段光尾；颜色从左到右越来越深。聚好后一道光从左扫到右，零星闪出四角星；随后一阵风从左往右吹过，金粉被卷着、拖着光尾散开。',
      },
    },
  },
  args: {
    text: '烫金 Aurum',
    density: 5,
    duration: 14,
    wind: 9,
    hold: 16,
    loop: true,
    backdrop: true,
    onComplete: fn(),
  },
  argTypes: {
    text: { control: 'text' },
    density: range(3, 8, 1),
    duration: range(6, 30, 1),
    wind: range(2, 20, 1),
    hold: range(0, 40, 1),
    playKey: { control: false },
    actionRef: { control: false },
  },
  // DustText always draws on its own dark stage, so it looks the same in both themes:
  // the Playground shows it once (two copies would only double the work being reviewed).
  render: function Render({ text, ...args }) {
    const [playKey, setPlayKey] = React.useState(0);
    const ref = React.useRef<DustTextActions | null>(null);
    return (
      <SceneReplay
        onReplay={() => setPlayKey((k) => k + 1)}
        tools={
          <Button variant="soft" size="sm" onClick={() => ref.current?.blow()}>
            吹散
          </Button>
        }
      >
        <div className="flex max-w-[820px] flex-col gap-[6px]">
          <DustText {...args} playKey={playKey} actionRef={ref} className="rounded-[10px]">
            {text}
          </DustText>
          <span className="text-[11px] text-fg-faint">
            金粉聚字自带暗色金粉台，亮色、暗色主题下看起来一样。
          </span>
        </div>
      </SceneReplay>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A brand intro, an achievement that stays formed, and a compact countdown banner. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes className="gap-[22px]">
          {() => (
            <>
              <Example label="品牌开场">
                <DustText playKey={k} className="w-full rounded-card">
                  agent-ui
                </DustText>
              </Example>
              <Example label="成就解锁 · 聚好后停住">
                <DustText
                  playKey={k}
                  loop={false}
                  density={4}
                  className="h-[160px]! w-full rounded-card"
                >
                  成就解锁
                </DustText>
              </Example>
              <Example label="倒计时横幅 · 稀疏">
                <DustText
                  playKey={k}
                  density={7}
                  hold={8}
                  className="h-[120px]! w-full rounded-card"
                >
                  3 天后开幕
                </DustText>
              </Example>
            </>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
};
