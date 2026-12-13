import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Example, SceneReplay, SceneThemes, range } from '../../showcase/effects-kit';
import { PourText } from './pour-text';

const meta = {
  title: 'Effects/Story/PourText',
  component: PourText,
  parameters: {
    docs: {
      description: {
        component:
          '酒液灌字：香槟瓶斜着伸进来往玻璃字里倒，酒柱会晃，落点溅起小酒滴、翻起白沫；液面有高光和水波，底部一串串细泡往上冒；快满时起泡沫，满了溢出字顶，再一颗颗破掉。滚出屏幕、切走标签页会暂停；减少动态效果时直接显示倒满的样子。',
      },
    },
  },
  args: {
    text: '干杯',
    wine: 'champagne',
    duration: 30,
    bubbles: 26,
    slosh: 6,
    foam: 18,
    backdrop: true,
  },
  argTypes: {
    wine: { control: 'inline-radio', options: ['champagne', 'rose', 'amber'] },
    duration: range(12, 60, 1),
    bubbles: range(0, 40, 1),
    slosh: range(0, 12, 1),
    foam: range(0, 30, 1),
    colors: { control: 'object' },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: function Render(args) {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes>{() => <PourText {...args} playKey={k} className="w-full" />}</SceneThemes>
      </SceneReplay>
    );
  },
} satisfies Meta<typeof PourText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A toast on an invitation, a rosé greeting card and an amber "done" banner. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes className="gap-[22px]">
          {() => (
            <>
              <Example label="年会邀请函：干杯">
                <PourText playKey={k} text="干杯" className="h-[220px]! w-full" />
              </Example>
              <Example label="贺卡 · 玫瑰酒色">
                <PourText
                  playKey={k}
                  text="生日快乐"
                  wine="rose"
                  duration={24}
                  className="h-[200px]! w-full"
                />
              </Example>
              <Example label="任务完成横幅 · 琥珀 · 不晃">
                <PourText
                  playKey={k}
                  text="完成"
                  wine="amber"
                  slosh={0}
                  foam={10}
                  className="h-[160px]! w-full"
                />
              </Example>
            </>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
};
