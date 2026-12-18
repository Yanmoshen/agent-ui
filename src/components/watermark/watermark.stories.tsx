import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Descriptions } from '../descriptions/descriptions';
import { Watermark } from './watermark';

const meta = {
  title: 'Data Display/Watermark',
  component: Watermark,
  args: {
    content: ['agent-ui 机密文档', '林清和 · 2026-04-12'],
    rotate: -22,
    opacity: 0.16,
    fontSize: 13,
    width: 168,
    height: 68,
    gap: [88, 72],
    antiTamper: true,
  },
  argTypes: {
    rotate: { control: { type: 'number', min: -60, max: 60 } },
    opacity: { control: { type: 'number', min: 0.04, max: 0.45, step: 0.02 } },
    fontSize: { control: { type: 'number', min: 10, max: 24 } },
  },
} satisfies Meta<typeof Watermark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <Watermark {...args} className="rounded-control bg-surface shadow-elev-1">
          <div className="p-6">
            <div className="mb-1 text-xs font-semibold tracking-wider text-ink">
              INTERNAL CONFIDENTIAL · 内部保密文件
            </div>
            <h3 className="m-0 text-base font-semibold text-fg">
              2026 年度核心客户定制礼遇结算方案
            </h3>
            <p className="mt-2 mb-4 text-xs leading-relaxed text-fg-muted">
              本文件仅供核心项目组成员查阅，请勿对外转发或截屏外泄。水印层采用离屏 Canvas
              单次绘制平铺，明暗主题自动适配，并启用 MutationObserver 防篡改守护（静息与离屏 0
              rAF、零额外 CPU 占用）。
            </p>
            <Descriptions
              bordered
              size="sm"
              columns={{ base: 1, sm: 2 }}
              items={[
                { label: '密级标识', value: 'A2 · 内部核心机密' },
                { label: '归属部门', value: '品牌商业化与大客户中心' },
                { label: '季度预算上限', value: '¥ 4,860,000.00', mono: true },
                { label: '审计追踪号', value: 'DOC-2026-0412-991A', mono: true },
              ]}
            />
          </div>
        </Watermark>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Watermark
            content="仅限审批流转 · 禁止外传"
            rotate={-18}
            opacity={0.14}
            gap={[76, 64]}
            className="rounded-control bg-surface p-5 shadow-elev-1"
          >
            <div className="text-sm font-semibold text-fg">单行紧凑水印</div>
            <p className="mt-2 mb-0 text-xs leading-6 text-fg-muted">
              适用于合同预览、电子凭证、财务报表导出页等业务场景，pointer-events: none
              完全不阻塞下方正文选中与按钮点击。
            </p>
          </Watermark>

          <Watermark
            content={['AURUM DESIGN SYSTEM', 'PREVIEW ONLY · 2026']}
            rotate={-28}
            opacity={0.18}
            fontSize={12}
            gap={[84, 72]}
            className="rounded-control bg-surface p-5 shadow-elev-1"
          >
            <div className="text-sm font-semibold text-fg">双行高辨识度水印</div>
            <p className="mt-2 mb-0 text-xs leading-6 text-fg-muted">
              在亮色背景下采用暖古铜墨色，在暗色背景下自动切换为柔和浅金箔色，兼顾可读性与低干扰体验。
            </p>
          </Watermark>
        </div>
      )}
    </Themes>
  ),
};
