import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { HoverStages } from '../../showcase/hover-kit';
import { UnderlineDraw, type UnderlineDrawProps } from './underline-draw';

const meta = {
  title: 'Effects/Hover/UnderlineDraw',
  component: UnderlineDraw,
  parameters: {
    docs: {
      description: {
        component:
          '下划线画出：链接的金色渐变下划线从左（或从中间）画出，离开时朝右收走。下划线跟着文字折行，一行接一行地画；渐变的颜色固定在文字上，不随画线滑动。',
      },
    },
  },
  args: { thickness: 2, offset: 2, origin: 'left', duration: 420, halo: 1 },
  argTypes: {
    thickness: range(0.5, 6, 0.5),
    offset: range(0, 10, 0.5),
    origin: { control: 'inline-radio', options: ['left', 'center'] },
    duration: range(100, 1600, 10),
    halo: range(0, 1, 0.05),
    from: color,
    to: color,
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标移到金色链接上：下划线画出；移开时朝右收走。第二个链接会折行。
      </PointerHint>
      <HoverStages>
        {() => (
          <p className="m-0 max-w-[320px] text-[16px] leading-[1.9] text-fg">
            阅读
            <UnderlineDraw {...args} asChild>
              <a href="#u" className="font-[650] text-ink" onClick={(e) => e.preventDefault()}>
                使用条款
              </a>
            </UnderlineDraw>
            之前，请先看看
            <UnderlineDraw {...args} asChild>
              <a href="#u2" className="font-[650] text-ink" onClick={(e) => e.preventDefault()}>
                我们如何收集、保存和使用你的个人信息
              </a>
            </UnderlineDraw>
            。
          </p>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<UnderlineDrawProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Links in a paragraph, a footer link row and a centred heading link. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到链接上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="正文里的链接">
              <p className="m-0 max-w-[340px] text-[14px] leading-[1.9] text-fg-muted">
                新版本支持
                <UnderlineDraw asChild>
                  <a href="#a" className="text-ink" onClick={(e) => e.preventDefault()}>
                    离线同步
                  </a>
                </UnderlineDraw>
                和
                <UnderlineDraw asChild>
                  <a href="#b" className="text-ink" onClick={(e) => e.preventDefault()}>
                    多人协作编辑
                  </a>
                </UnderlineDraw>
                ，完整变化请查看更新日志。
              </p>
            </Example>
            <Example label="页脚链接 · 从中间画出、细一点">
              <nav className="flex gap-[18px] text-[13px] text-fg-muted">
                {['关于我们', '加入我们', '联系客服'].map((t) => (
                  <UnderlineDraw key={t} asChild origin="center" thickness={1.5}>
                    <a href="#f" className="text-inherit" onClick={(e) => e.preventDefault()}>
                      {t}
                    </a>
                  </UnderlineDraw>
                ))}
              </nav>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
