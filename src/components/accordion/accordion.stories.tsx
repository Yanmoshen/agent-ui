import type { Meta, StoryObj } from '@storybook/react-vite';
import { CreditCard, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Themes } from '../../showcase/story-kit';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionItemData,
} from './accordion';

const FAQ_ITEMS: AccordionItemData[] = [
  {
    value: 'faq-1',
    icon: <Sparkles />,
    title: '金箔主题如何同时兼容亮色与暗色模式？',
    content:
      '所有表面、阴影、发丝线与烫金渐变均通过 CSS 自定义属性定义，在任意祖先节点添加 .dark 或 data-theme="dark" 即可瞬时切换至暖牛皮纸暗色表面，无需重写组件样式。',
  },
  {
    value: 'faq-2',
    icon: <Truck />,
    title: '虚拟列表在 10,000 条数据时为什么不会卡顿？',
    content:
      'VirtualList 仅渲染当前视口高度加 overscan 缓冲区内的节点，并采用懒增量前缀和索引与单一共享 ResizeObserver 缓存动态行高，滚动条位置通过 GPU transform 直接更新。',
  },
  {
    value: 'faq-3',
    icon: <ShieldCheck />,
    title: '无障碍与键盘导航支持哪些操作？',
    content:
      '折叠面板完整实现了 WAI-ARIA Disclosure 模式：支持上下方向键循环切换标题焦点、Home/End 快速跳至首尾项、Enter 或 Space 展开收起，折叠区域自动设置 inert 防止误入焦点。',
  },
  {
    value: 'faq-4',
    icon: <CreditCard />,
    title: '企业版授权与按需引入体积如何控制？',
    content:
      '主入口、动效入口、图表与地图数据均按子路径拆分并支持 Tree-Shaking，所有数值与视觉上限均通过 Props 暴露且不引入冗余运行时依赖。',
  },
];

const meta = {
  title: 'Data Display/Accordion',
  component: Accordion,
  args: {
    type: 'single',
    collapsible: true,
    variant: 'card',
    defaultValue: 'faq-1',
  },
  argTypes: {
    type: { control: 'inline-radio', options: ['single', 'multiple'] },
    variant: { control: 'inline-radio', options: ['card', 'separated', 'flush'] },
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() =>
        args.type === 'multiple' ? (
          <Accordion
            type="multiple"
            variant={args.variant}
            defaultValue={['faq-1', 'faq-2']}
            items={FAQ_ITEMS}
          />
        ) : (
          <Accordion
            type="single"
            collapsible={args.collapsible}
            variant={args.variant}
            defaultValue={typeof args.defaultValue === 'string' ? args.defaultValue : 'faq-1'}
            items={FAQ_ITEMS}
          />
        )
      }
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-6">
          <div>
            <p className="m-0 mb-2.5 text-xs font-semibold text-fg-muted">
              独立浮起卡片 · 多项同时展开
            </p>
            <Accordion type="multiple" variant="separated" defaultValue={['faq-1', 'faq-3']}>
              {FAQ_ITEMS.map((item) => (
                <AccordionItem key={item.value} value={item.value}>
                  <AccordionTrigger icon={item.icon}>{item.title}</AccordionTrigger>
                  <AccordionContent>{item.content}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          <div>
            <p className="m-0 mb-2.5 text-xs font-semibold text-fg-muted">
              极简细线模式（含禁用项）
            </p>
            <Accordion type="single" collapsible variant="flush" defaultValue="faq-1">
              {FAQ_ITEMS.slice(0, 3).map((item, idx) => (
                <AccordionItem key={item.value} value={item.value} disabled={idx === 2}>
                  <AccordionTrigger>{item.title}</AccordionTrigger>
                  <AccordionContent>{item.content}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      )}
    </Themes>
  ),
};
