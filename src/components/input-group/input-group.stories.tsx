import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Select, SelectItem } from '../select/select';
import {
  CountdownButton,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from './input-group';

const meta = {
  title: 'Components/InputGroup',
  component: InputGroup,
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const PhoneIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
  >
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 18h2" />
  </svg>
);

const zhCountdown = {
  label: '获取验证码',
  countdownLabel: (s: number) => `${s} 秒后重发`,
  resendLabel: '重新发送',
};

function Demo() {
  return (
    <Cell
      n="11"
      title="输入组合"
      en="InputGroup"
      hint="输入框前后可以接文字、符号、图标、下拉或按钮，整组共用一个聚焦光圈；聚焦时前后缀也变成浅金。"
    >
      <div className="flex flex-col gap-[10px]">
        <InputGroup>
          <InputGroupAddon>https://</InputGroupAddon>
          <InputGroupInput placeholder="your-site" aria-label="网址" />
          <InputGroupAddon>.com</InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon variant="strong">¥</InputGroupAddon>
          <InputGroupInput placeholder="0.00" inputMode="decimal" aria-label="金额" />
          <InputGroupAddon>元</InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon variant="bare">
            <PhoneIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="手机号" inputMode="tel" aria-label="手机号" />
          <CountdownButton {...zhCountdown} />
        </InputGroup>
      </div>
    </Cell>
  );
}

/** Prototype card 11, plus the countdown "获取验证码" button (exported as CountdownButton). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** A select addon and a plain fused button. */
export const SelectAndButton: Story = {
  render: () => (
    <div className="flex max-w-[380px] flex-col gap-[10px]">
      <InputGroup>
        <InputGroupAddon>
          <Select aria-label="协议" variant="bare" defaultValue="https">
            <SelectItem value="https">https://</SelectItem>
            <SelectItem value="http">http://</SelectItem>
          </Select>
        </InputGroupAddon>
        <InputGroupInput placeholder="example.com" aria-label="网址" />
      </InputGroup>
      <InputGroup>
        <InputGroupInput placeholder="邀请码" aria-label="邀请码" />
        <InputGroupButton>兑换</InputGroupButton>
      </InputGroup>
    </div>
  ),
};

/** CountdownButton on its own is a soft Button. */
export const Countdown: Story = {
  render: () => <CountdownButton seconds={5} {...zhCountdown} />,
};
