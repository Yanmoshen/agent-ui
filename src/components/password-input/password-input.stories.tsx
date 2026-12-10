import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { PasswordInput } from './password-input';

const zh = {
  toggleLabel: '显示密码',
  strengthTitle: '强度：',
  strengthLabels: ['未输入', '弱', '一般', '好', '很强'] as const,
  capsLockLabel: '大写锁定已开启',
};

const meta = {
  title: 'Components/PasswordInput',
  component: PasswordInput,
  args: { placeholder: '至少 8 位', 'aria-label': '新密码', showStrength: true, ...zh },
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  return (
    <Cell
      n="08"
      title="密码输入"
      en="PasswordInput"
      hint="眼睛按钮切换显示（闭眼时画一道斜线）；下面四格强度条随输入变色；开着大写锁定会在同一行提醒，不挤占位置。"
    >
      <span className="mb-[6px] block text-[12px] font-[550]">新密码</span>
      <PasswordInput
        aria-label="新密码"
        placeholder="至少 8 位"
        autoComplete="new-password"
        showStrength
        {...zh}
      />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[340px]">
      <PasswordInput {...args} />
    </div>
  ),
};

/** Prototype card 08. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Pre-filled, to show the meter in each state. */
export const Strengths: Story = {
  render: () => (
    <div className="flex max-w-[340px] flex-col gap-3">
      {['abc', 'abcdefg1', 'Abcdefg12', 'Abcdefg1!x'].map((v) => (
        <PasswordInput key={v} aria-label="密码" defaultValue={v} showStrength {...zh} />
      ))}
    </div>
  ),
};

/** Without the meter the Caps Lock warning is an icon inside the field. */
export const Plain: Story = {
  render: () => (
    <div className="max-w-[340px]">
      <PasswordInput aria-label="密码" placeholder="密码" {...zh} />
    </div>
  ),
};
