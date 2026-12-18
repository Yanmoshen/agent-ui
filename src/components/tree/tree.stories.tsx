import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Tree } from './tree';
import type { TreeNodeData } from './tree-engine';

const DIVISIONS = [
  '产品体验中心',
  '基础架构部',
  '数据智能部',
  '品牌设计院',
  '商业增长部',
  '企业交付中心',
  '安全合规部',
  '运营策略部',
  '供应链中心',
  '客户成功部',
];

const TEAMS = ['核心研发组', '平台工程组', '质量保障组', '交互研究组', '方案架构组'];
const MEMBERS = [
  '林清和',
  '周以安',
  '沈知微',
  '陈默',
  '顾南枝',
  '陆星辰',
  '苏明远',
  '许嘉言',
  '谢晚晴',
  '温景行',
];

function buildOrgTree1000(): TreeNodeData[] {
  // 10 divisions × 5 teams × 19 members = 10 + 50 + 950 = 1,010 nodes
  return DIVISIONS.map((divName, dIdx) => ({
    id: `div-${dIdx}`,
    label: divName,
    meta: '95 人',
    children: TEAMS.map((teamName, tIdx) => ({
      id: `div-${dIdx}-team-${tIdx}`,
      label: `${divName.slice(0, 2)} · ${teamName}`,
      meta: '19 人',
      children: Array.from({ length: 19 }, (_, mIdx) => {
        const person = MEMBERS[(dIdx + tIdx + mIdx) % MEMBERS.length]!;
        const seq = dIdx * 95 + tIdx * 19 + mIdx + 1;
        return {
          id: `emp-${seq}`,
          label: `${person} · 工号 E${String(1000 + seq)}`,
          meta: mIdx === 0 ? '负责人' : `P${6 + (mIdx % 3)}`,
        };
      }),
    })),
  }));
}

const ORG_TREE_1000 = buildOrgTree1000();

const COMPACT_ORG: TreeNodeData[] = [
  {
    id: 'hq',
    label: '鎏金科技集团',
    meta: '总部',
    children: [
      {
        id: 'design',
        label: '设计体验委员会',
        meta: '3 组',
        children: [
          { id: 'd-sys', label: '设计系统组 · 林清和', meta: '负责人' },
          { id: 'd-motion', label: '动效工坊 · 沈知微', meta: '主设计师' },
          { id: 'd-brand', label: '品牌视觉 · 顾南枝', meta: '资深设计' },
        ],
      },
      {
        id: 'eng',
        label: '前端与图形工程部',
        meta: '3 组',
        children: [
          { id: 'e-core', label: '组件内核 · 周以安', meta: '架构师' },
          { id: 'e-viz', label: '数据可视化 · 陈默', meta: '技术专家' },
          { id: 'e-perf', label: '性能治理 · 陆星辰', meta: '已冻结', disabled: true },
        ],
      },
      {
        id: 'ops',
        label: '交付与客户成功部',
        meta: '2 组',
        children: [
          { id: 'o-ent', label: '大客户交付 · 苏明远' },
          { id: 'o-doc', label: '文档与生态 · 谢晚晴' },
        ],
      },
    ],
  },
];

const meta = {
  title: 'Data Display/Tree',
  component: Tree,
  args: {
    nodes: ORG_TREE_1000,
    checkable: true,
    cascadeCheck: true,
    searchable: true,
    showLines: true,
    virtualized: true,
    height: 360,
    indentSize: 20,
    rowHeight: 34,
    bordered: true,
    radius: 8,
  },
  argTypes: {
    nodes: { table: { disable: true } },
    selectionMode: { control: 'inline-radio', options: ['single', 'multiple', 'none'] },
    height: { control: { type: 'number', min: 200, max: 560 } },
    indentSize: { control: { type: 'number', min: 12, max: 32 } },
  },
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <Tree
          {...args}
          nodes={ORG_TREE_1000}
          defaultExpandedIds={['div-0', 'div-0-team-0', 'div-1', 'div-1-team-0', 'div-2']}
          defaultCheckedIds={['div-0-team-0']}
          searchPlaceholder="搜索部门、小组或员工（1,010 节点）…"
          label="企业组织架构树"
        />
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-fg-muted">
              级联复选框与半选态（含禁用节点）
            </div>
            <Tree
              nodes={COMPACT_ORG}
              defaultExpandAll
              checkable
              cascadeCheck
              defaultCheckedIds={['d-sys', 'd-motion', 'e-core']}
              searchable
              searchPlaceholder="过滤组织节点…"
            />
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold text-fg-muted">
              键盘导航单选模式（方向键 / Home / End / Enter）
            </div>
            <Tree
              nodes={COMPACT_ORG}
              defaultExpandedIds={['hq', 'design', 'eng']}
              selectionMode="single"
              defaultSelectedIds={['d-sys']}
              showLines
            />
          </div>
        </div>
      )}
    </Themes>
  ),
};
