import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button/button';
import { Cell, Lab, Themes } from '../../showcase/story-kit';
import { Steps, type StepItem, type StepsLabels } from './steps';

const SIGNUP: StepItem[] = [
  { title: '账号', description: '邮箱和密码' },
  { title: '资料', description: '头像和昵称' },
  { title: '偏好', description: '主题和语言' },
  { title: '完成', description: '开始使用' },
];

const SHIPPING: StepItem[] = [
  { title: '已下单', description: '订单号 AU-0412', meta: '12-08 14:02' },
  { title: '已发货', description: '杭州转运中心', meta: '12-09 09:30' },
  { title: '运输中', description: '预计明天送达', meta: '进行中' },
  { title: '已签收' },
];

const ZH: Partial<StepsLabels> = {
  status: (s) => ({ done: '已完成', current: '进行中', upcoming: '未开始' })[s],
  goBack: (t) => `退回到“${t}”`,
};

const meta = {
  title: 'Components/Steps',
  component: Steps,
  args: { items: SIGNUP, defaultValue: 1, labels: ZH },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Steps>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [step, setStep] = useState(1);
  return (
    <Cell
      n="09"
      title="步骤条"
      en="Steps"
      hint="连接线和进度条一样，越往右越深。到达新的一步时节点弹一下，完成的节点变成金章、画上勾，点它可以退回去。下面是竖排的物流进度。"
    >
      <Steps items={SIGNUP} value={step} onValueChange={setStep} labels={ZH} />
      <div className="mt-[14px] flex justify-end gap-[8px]">
        <Button variant="ghost" size="sm" disabled={step === 0} onClick={() => setStep(step - 1)}>
          上一步
        </Button>
        <Button size="sm" disabled={step >= SIGNUP.length} onClick={() => setStep(step + 1)}>
          下一步
        </Button>
      </div>
      <div className="mt-[14px] flex flex-col gap-[10px]">
        <Lab>竖排</Lab>
        <Steps
          items={SHIPPING}
          defaultValue={2}
          orientation="vertical"
          clickable={false}
          labels={ZH}
        />
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 09: the horizontal sign-up flow and a vertical shipping timeline. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Every step done. */
export const AllDone: Story = { args: { defaultValue: 4 } };

/** The shipping timeline on its own. */
export const Vertical: Story = {
  args: { items: SHIPPING, defaultValue: 2, orientation: 'vertical', clickable: false },
};
