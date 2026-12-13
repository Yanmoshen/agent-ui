import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Button } from '../../components/button/button';
import { Example, SceneReplay, SceneThemes, range } from '../../showcase/effects-kit';
import { GoldStamp } from './gold-stamp';

const meta = {
  title: 'Effects/Story/GoldStamp',
  component: GoldStamp,
  parameters: {
    docs: {
      description: {
        component:
          '烫金盖章：镜头从正上方往下看，铜底木柄的印章从高处垂直落下，越来越近，影子越收越紧；对准后稳稳压下，纸面一震，一圈金色冲击波散开，碎金箔向四周溅开；垂直抬起后留下一枚端正、压凹、带金属反光、略有斑驳的金印，最后一道光扫过。包住要盖章的内容，用 placement 放印。',
      },
    },
  },
  args: {
    ringText: 'AGENT UI · 精选认证 · 2026',
    centerText: '金',
    ink: 'gold',
    force: 6,
    placement: 'bottom-right',
    size: 130,
    autoPlay: true,
  },
  argTypes: {
    ink: { control: 'inline-radio', options: ['gold', 'cinnabar'] },
    force: range(1, 10, 1),
    size: range(70, 170, 1),
    placement: {
      control: 'select',
      options: ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'],
    },
    playKey: { control: false },
    actionRef: { control: false },
    children: { control: false },
  },
  render: function Render(args) {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes>
          {() => (
            <div className="fx-stage h-[320px]!">
              <GoldStamp {...args} playKey={k} className="mt-[40px]">
                <Certificate />
              </GoldStamp>
            </div>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
} satisfies Meta<typeof GoldStamp>;

export default meta;
type Story = StoryObj<typeof meta>;

function Certificate({ title = '作品认证书' }: { title?: string }) {
  return (
    <div className="fx-doc">
      <h4>{title}</h4>
      <i style={{ width: '80%' }} />
      <i />
      <i style={{ width: '64%' }} />
      <i style={{ width: '90%' }} />
      <i style={{ width: '46%' }} />
      <span className="fx-sign">签章处</span>
    </div>
  );
}

export const Playground: Story = {};

function Approve() {
  const [k, setK] = React.useState<number | undefined>(undefined);
  return (
    <div className="flex flex-col items-start gap-[10px]">
      <GoldStamp
        autoPlay={false}
        playKey={k}
        ink="cinnabar"
        centerText="准"
        ringText="审批通过 · APPROVED · 财务部"
        size={96}
        force={8}
      >
        <div className="fx-doc h-[170px]! w-[260px]!">
          <h4>报销单 No.0427</h4>
          <i style={{ width: '70%' }} />
          <i />
          <i style={{ width: '52%' }} />
        </div>
      </GoldStamp>
      <Button size="sm" onClick={() => setK((x) => (x ?? 0) + 1)}>
        审批通过
      </Button>
    </div>
  );
}

/** A certificate stamped when it scrolls in, and an approval stamped on a button press. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <SceneReplay onReplay={() => setK((x) => x + 1)}>
        <SceneThemes className="gap-[28px]">
          {() => (
            <>
              <Example label="证书：滚到眼前时盖章">
                <GoldStamp playKey={k} centerText="优" ringText="年度优秀作品 · 2026 · AGENT UI">
                  <Certificate title="荣誉证书" />
                </GoldStamp>
              </Example>
              <Example label="审批：点按钮盖朱砂章">
                <Approve />
              </Example>
            </>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
};
