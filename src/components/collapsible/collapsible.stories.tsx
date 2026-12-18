import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible';

const ARTICLE_PREVIEW =
  '在设计触感奢华的界面时，层级感并非来自生硬的边框线条，而是源自纸面微梯度、柔和的多层阴影以及克制的烫金高光。当用户展开长文说明或查看附加参数时，面板应当以自然流畅的网格高度过渡展开，并在收起状态下保持阅读视线的整洁与专注。在暗色主题下，暖牛皮纸黑底配以低饱和琥珀金细线，能有效避免纯黑背景带来的眩光疲劳。';

const meta = {
  title: 'Data Display/Collapsible',
  component: Collapsible,
  args: {
    defaultOpen: false,
    surface: 'card',
    previewLines: 2,
    expandLabel: '展开全文',
    collapseLabel: '收起正文',
  },
  argTypes: {
    surface: { control: 'inline-radio', options: ['none', 'card'] },
    previewLines: { control: { type: 'number', min: 1, max: 5 } },
  },
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <Collapsible {...args} preview={ARTICLE_PREVIEW}>
          <p className="mt-2.5 mb-0 text-[13px] leading-[1.65] text-fg-muted">
            此外，组件通过 <code>grid-template-rows: 0fr / 1fr</code>{' '}
            实现零布局测量的平滑展开，收起时自动为隐藏内容添加 <code>inert</code> 属性，确保 Tab
            焦点与屏幕阅读器不会落入不可见区域。
          </p>
        </Collapsible>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-5">
          <Collapsible surface="card" preview={ARTICLE_PREVIEW} previewLines={2} />

          <Collapsible surface="card" defaultOpen>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[13.5px] font-semibold">高级部署参数（组合式用法）</div>
                <div className="text-xs text-fg-muted">自定义触发器与折叠内容区域</div>
              </div>
              <CollapsibleTrigger className="mt-0">切换配置</CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-[7px] bg-surface-2 p-3 text-xs text-fg-muted">
                <div>
                  <div className="text-fg-faint">发布集群</div>
                  <div className="font-aui-mono font-semibold text-fg">cn-east-prod-01</div>
                </div>
                <div>
                  <div className="text-fg-faint">超时阈值</div>
                  <div className="font-aui-mono font-semibold text-fg nums">30,000 ms</div>
                </div>
                <div>
                  <div className="text-fg-faint">灰度流量</div>
                  <div className="font-aui-mono font-semibold text-fg nums">15%</div>
                </div>
                <div>
                  <div className="text-fg-faint">回滚策略</div>
                  <div className="font-semibold text-fg">自动健康检查回退</div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
    </Themes>
  ),
};
