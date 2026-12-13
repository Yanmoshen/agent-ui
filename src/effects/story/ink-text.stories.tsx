import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Example, SceneReplay, SceneThemes, range } from '../../showcase/effects-kit';
import { InkText } from './ink-text';

const meta = {
  title: 'Effects/Story/InkText',
  component: InkText,
  parameters: {
    docs: {
      description: {
        component:
          '墨迹晕开字：毛笔按真实笔顺一笔一笔写，落笔处墨色重、边缘更深，水分往纸里洇出淡淡的晕；写完墨迹慢慢收干，一张金箔从左扫过贴上去，多余的碎金箔飘落，最后一道光扫过金字。笔顺数据随库附带（约 9,500 个常用汉字，按需分块加载，不联网）；没有笔顺的字（生僻字、英文）整字洇开。',
      },
    },
  },
  args: {
    text: '流金',
    duration: 9,
    bleed: 10,
    gild: true,
    backdrop: true,
  },
  argTypes: {
    duration: range(4, 20, 1),
    bleed: range(0, 20, 1),
    getStrokes: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: function Render(args) {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes>{() => <InkText {...args} playKey={k} className="w-full" />}</SceneThemes>
      </SceneReplay>
    );
  },
} satisfies Meta<typeof InkText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A brand title, a quick signature-style word without gold, and a Latin fallback. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes className="gap-[22px]">
          {() => (
            <>
              <Example label="品牌标题：墨韵流金">
                <InkText playKey={k} text="墨韵流金" className="h-[200px]! w-full" />
              </Example>
              <Example label="题字 · 快写 · 不贴金">
                <InkText
                  playKey={k}
                  text="福"
                  duration={6}
                  gild={false}
                  className="h-[160px]! w-full"
                />
              </Example>
              <Example label="没有笔顺的字：整字洇开">
                <InkText playKey={k} text="Au" className="h-[140px]! w-full" />
              </Example>
            </>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
};
