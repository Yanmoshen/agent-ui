import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Kanban } from './kanban';
import type { KanbanCardData, KanbanColumnData } from './kanban-engine';

const COLUMNS: readonly KanbanColumnData[] = [
  { id: 'backlog', title: '待规划', subtitle: '需求池与评审中', wipLimit: 5, accent: 'ink' },
  { id: 'progress', title: '研发中', subtitle: '当前迭代开发', wipLimit: 3, accent: 'gold' },
  { id: 'review', title: '代码评审', subtitle: '性能与无障碍复核', wipLimit: 2, accent: 'wine' },
  { id: 'done', title: '已交付', subtitle: '已合入主干', accent: 'sage' },
];

const INITIAL_CARDS: readonly KanbanCardData[] = [
  {
    id: 'k-1',
    columnId: 'backlog',
    title: 'DataTable 5,000 行虚拟滚动索引优化',
    description: '确保排序与筛选在 4× CPU 节流下保持 0 长任务。',
    accent: 'gold',
    tags: ['性能治理', 'DataTable'],
    assignee: { name: '周以安' },
    meta: 'AUI-501',
  },
  {
    id: 'k-2',
    columnId: 'backlog',
    title: 'QRCode 纯 TypeScript UTF-8 编码器',
    description: '支持中文与 L/M/Q/H 四档纠错，零外部依赖与网络请求。',
    accent: 'sage',
    tags: ['算法', 'QRCode'],
    assignee: { name: '陈默' },
    meta: 'AUI-502',
  },
  {
    id: 'k-3',
    columnId: 'progress',
    title: 'Lightbox 滚轮缩放与拖拽平移手势',
    description: '纯 transform 合成层缩放与 90° 旋转，拖拽时禁用文本选中。',
    accent: 'gold',
    tags: ['交互动效', 'Lightbox'],
    assignee: { name: '林清和' },
    meta: 'AUI-503',
  },
  {
    id: 'k-4',
    columnId: 'progress',
    title: 'Tree 组织架构树级联半选状态机',
    description: '支持全键盘方向键漫游与 1,000+ 节点虚拟化视口渲染。',
    accent: 'wine',
    tags: ['无障碍', 'Tree'],
    assignee: { name: '沈知微' },
    meta: 'AUI-504',
  },
  {
    id: 'k-5',
    columnId: 'review',
    title: 'Watermark 离屏画布平铺与防篡改守卫',
    description: '仅使用 MutationObserver 监控，静息与离屏 0 rAF。',
    accent: 'wine',
    tags: ['安全合规', 'Watermark'],
    assignee: { name: '陆星辰' },
    meta: 'AUI-505',
  },
  {
    id: 'k-6',
    columnId: 'done',
    title: 'Carousel 离屏自动暂停与金箔指示器',
    description: '接入 useMotionGate，悬停、聚焦、离屏与减弱动效均自动暂停。',
    accent: 'sage',
    tags: ['媒体展示', 'Carousel'],
    assignee: { name: '顾南枝' },
    meta: 'AUI-506',
  },
];

const meta = {
  title: 'Data Display/Kanban',
  component: Kanban,
  args: {
    columns: COLUMNS,
    cards: INITIAL_CARDS,
    columnWidth: 276,
    columnGap: 14,
    cardRadius: 8,
    draggable: true,
    showQuickMoveActions: true,
  },
  argTypes: {
    columns: { table: { disable: true } },
    cards: { table: { disable: true } },
    columnWidth: { control: { type: 'number', min: 220, max: 360 } },
    columnGap: { control: { type: 'number', min: 8, max: 28 } },
    cardRadius: { control: { type: 'number', min: 0, max: 16 } },
  },
} satisfies Meta<typeof Kanban>;

export default meta;
type Story = StoryObj<typeof meta>;

function KanbanBoardDemo(args: React.ComponentProps<typeof Kanban>) {
  const [cards, setCards] = useState<KanbanCardData[]>(() => [...INITIAL_CARDS]);
  return (
    <Kanban
      {...args}
      columns={COLUMNS}
      cards={cards}
      onMoveCard={(next) => setCards(next)}
      label="研发任务看板"
    />
  );
}

export const Playground: Story = {
  render: (args) => <Themes>{() => <KanbanBoardDemo {...args} />}</Themes>,
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => {
        const overloaded: KanbanCardData[] = [
          ...INITIAL_CARDS,
          {
            id: 'k-7',
            columnId: 'review',
            title: '补充 Batch 7 单元测试与冒烟用例',
            accent: 'gold',
            tags: ['测试'],
            assignee: { name: '苏明远' },
            meta: 'AUI-507',
          },
          {
            id: 'k-8',
            columnId: 'review',
            title: '更新 README 与总览页 20 个展示组件',
            accent: 'wine',
            tags: ['文档'],
            assignee: { name: '谢晚晴' },
            meta: 'AUI-508',
          },
        ];
        return (
          <div className="flex flex-col gap-2">
            <div className="text-xs text-fg-muted">
              「代码评审」列超出 WIP 上限（3 / 2）时自动以酒红高亮提示；支持拖拽或 Alt+方向键移动。
            </div>
            <Kanban columns={COLUMNS} cards={overloaded} columnWidth={268} maxColumnHeight={360} />
          </div>
        );
      }}
    </Themes>
  ),
};
