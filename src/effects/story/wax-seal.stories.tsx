import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Button } from '../../components/button/button';
import { Example, SceneThemes } from '../../showcase/effects-kit';
import { WaxSeal } from './wax-seal';

const meta = {
  title: 'Effects/Story/WaxSeal',
  component: WaxSeal,
  parameters: {
    docs: {
      description: {
        component:
          '火漆封印：“拆封”时封蜡抖一下，一道裂纹从上往下裂开，两半带着碎屑掉下去；封盖翻开露出深色烫金内衬，信纸弹出来，标题上扫过一道光。“封上”时信纸收回、封盖合上；点着的蜡条伸过来，滴下一颗热蜡，摊开时还在晃，冒着热气；铜印压下去再抬起，印纹出现，蜡慢慢冷却变暗。受控：open + onOpenChange；封着时点封蜡就是“拆封”。',
      },
    },
  },
  args: {
    wax: 'gold',
    monogram: 'A',
    openLabel: '拆封',
  },
  argTypes: {
    wax: { control: 'inline-radio', options: ['gold', 'wine', 'green'] },
    colors: { control: 'object' },
    open: { control: false },
    defaultOpen: { control: false },
    children: { control: false },
  },
  render: function Render(args) {
    const [open, setOpen] = React.useState(false);
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <div className="flex gap-[8px]">
          <Button size="sm" data-fx-open="" onClick={() => setOpen(true)}>
            拆封
          </Button>
          <Button size="sm" variant="soft" data-fx-close="" onClick={() => setOpen(false)}>
            封上
          </Button>
        </div>
        <div className="w-full">
          <SceneThemes>
            {() => (
              <div className="fx-stage h-[400px]!">
                <WaxSeal {...args} open={open} onOpenChange={setOpen}>
                  <Letter />
                </WaxSeal>
              </div>
            )}
          </SceneThemes>
        </div>
      </div>
    );
  },
} satisfies Meta<typeof WaxSeal>;

export default meta;
type Story = StoryObj<typeof meta>;

function Letter({
  kicker = 'INVITATION',
  title = '欢迎使用 agent-ui',
  lines = ['259 个组件，一路烫金'],
  sig = '— agent-ui',
}: {
  kicker?: string;
  title?: string;
  lines?: string[];
  sig?: string;
}) {
  return (
    <>
      <small className="aui-fx-seal-kicker">{kicker}</small>
      <strong className="aui-fx-seal-title">{title}</strong>
      <em className="aui-fx-seal-rule" />
      {lines.map((l) => (
        <span key={l} className="block">
          {l}
        </span>
      ))}
      <span className="aui-fx-seal-sig">{sig}</span>
    </>
  );
}

export const Playground: Story = {};

function Invitation() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex flex-col items-center gap-[10px]">
      <WaxSeal wax="wine" monogram="M" open={open} onOpenChange={setOpen}>
        <Letter
          kicker="WEDDING"
          title="诚邀您参加婚礼"
          lines={['2026 年 10 月 1 日 · 杭州']}
          sig="— 林 & 周"
        />
      </WaxSeal>
      <span className="text-[11px] text-fg-faint">点封蜡拆开</span>
    </div>
  );
}

function Offer() {
  const [open, setOpen] = React.useState(true);
  return (
    <div className="flex flex-col items-center gap-[10px]">
      <WaxSeal wax="green" monogram="O" open={open} onOpenChange={setOpen}>
        <Letter kicker="OFFER" title="恭喜加入团队" lines={['入职日期：下周一']} sig="— HR" />
      </WaxSeal>
      <Button size="sm" variant="soft" onClick={() => setOpen((o) => !o)}>
        {open ? '封存' : '再看一次'}
      </Button>
    </div>
  );
}

/** A wedding invitation opened by clicking the wax, and an offer letter sealed away. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="邀请函：点封蜡拆开">
            <Invitation />
          </Example>
          <Example label="录用通知：可再封上">
            <Offer />
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
