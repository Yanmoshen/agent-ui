import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { OTPInput } from './otp-input';

const cellLabel = (i: number) => `第 ${i + 1} 位`;

const meta = {
  title: 'Components/OTPInput',
  component: OTPInput,
  args: { 'aria-label': '验证码', groupSize: 3, getCellLabel: cellLabel },
  argTypes: { status: { control: 'inline-radio', options: ['idle', 'success', 'error'] } },
} satisfies Meta<typeof OTPInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const RIGHT = '246810';

function Demo() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const msg =
    status === 'success'
      ? '验证通过'
      : status === 'error'
        ? '验证码不对，请重新输入'
        : '验证码已发到 138****0021';
  return (
    <Cell
      n="10"
      title="验证码输入"
      en="OTP"
      hint="输完自动跳到下一格，退格回上一格，可以直接粘贴整串。正确码是 246810：对了六格依次变金跳一下，错了抖动变红。"
    >
      <OTPInput
        aria-label="验证码"
        groupSize={3}
        getCellLabel={cellLabel}
        value={code}
        status={status}
        onValueChange={(v) => {
          setCode(v);
          if (status !== 'idle') setStatus('idle');
        }}
        onComplete={(v) => {
          if (v === RIGHT) setStatus('success');
          else {
            setStatus('error');
            setTimeout(() => {
              setCode('');
              setStatus('idle');
            }, 650);
          }
        }}
      />
      <div
        className="mt-[8px] h-[20px] text-[12px] transition-colors"
        style={{
          color:
            status === 'success'
              ? 'var(--color-success)'
              : status === 'error'
                ? 'var(--color-danger)'
                : 'var(--color-fg-muted)',
        }}
      >
        {msg}
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 10. Paste "246810" for the gold wave, anything else for the shake. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** The two status looks, held still. */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <OTPInput aria-label="成功" defaultValue={RIGHT} status="success" groupSize={3} />
      <OTPInput aria-label="错误" defaultValue="135790" status="error" groupSize={3} />
    </div>
  ),
};

/** A 4-character code of letters and digits, using `pattern`. */
export const Alphanumeric: Story = {
  render: () => <OTPInput aria-label="邀请码" length={4} pattern={/^[A-Za-z0-9]$/} />,
};
