import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { QRCode } from './qr-code';

const meta = {
  title: 'Data Display/QRCode',
  component: QRCode,
  args: {
    value: 'https://agent-ui.dev/pay?order=AU20260412&memo=鎏金典藏礼盒',
    size: 184,
    level: 'M',
    quietZone: 4,
    dotStyle: 'rounded',
    renderAs: 'svg',
    goldFoil: true,
    status: 'active',
    bordered: true,
    radius: 8,
    caption: '微信 / 支付宝扫码 · 支持 UTF-8 中文编码',
  },
  argTypes: {
    level: { control: 'inline-radio', options: ['L', 'M', 'Q', 'H'] },
    dotStyle: { control: 'inline-radio', options: ['square', 'rounded', 'dots'] },
    renderAs: { control: 'inline-radio', options: ['svg', 'canvas'] },
    status: { control: 'inline-radio', options: ['active', 'expired', 'loading'] },
    size: { control: { type: 'number', min: 120, max: 280 } },
    quietZone: { control: { type: 'number', min: 0, max: 8 } },
  },
} satisfies Meta<typeof QRCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="flex flex-wrap items-start gap-6">
          <QRCode
            {...args}
            logo={
              <span className="grid size-full place-items-center rounded-[6px] bg-foil text-on-gold">
                <Sparkles className="size-4" />
              </span>
            }
          />
        </div>
      )}
    </Themes>
  ),
};

function ExpiredExample() {
  const [status, setStatus] = useState<'active' | 'expired' | 'loading'>('expired');
  const [token, setToken] = useState(1);

  const handleRefresh = () => {
    setStatus('loading');
    window.setTimeout(() => {
      setToken((t) => t + 1);
      setStatus('active');
    }, 600);
  };

  return (
    <QRCode
      value={`https://agent-ui.dev/checkin?token=${token}&scene=贵宾签到`}
      size={164}
      goldFoil
      dotStyle="rounded"
      status={status}
      statusText={status === 'loading' ? '正在刷新令牌…' : '收款码已过期'}
      onRefresh={handleRefresh}
      caption="过期刷新状态示例"
    />
  );
}

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-wrap items-start gap-5">
          <QRCode
            value="欢迎体验 agent-ui 鎏金组件库"
            size={164}
            dotStyle="square"
            level="M"
            caption="经典方块（SVG · 中文内容）"
          />
          <QRCode
            value="https://agent-ui.dev/share/aurum-gold"
            size={164}
            dotStyle="dots"
            goldFoil
            level="H"
            logo={
              <span className="grid size-full place-items-center rounded-[6px] bg-foil text-xs font-bold text-on-gold">
                金
              </span>
            }
            caption="烫金圆点 + 居中徽标（H 级纠错）"
          />
          <QRCode
            value="https://agent-ui.dev/canvas-mode"
            size={164}
            renderAs="canvas"
            dotStyle="rounded"
            goldFoil
            caption="Canvas 渲染模式"
          />
          <ExpiredExample />
        </div>
      )}
    </Themes>
  ),
};
