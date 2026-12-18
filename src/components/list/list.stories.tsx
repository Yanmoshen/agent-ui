import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Avatar } from '../avatar/avatar';
import { Button } from '../button/button';
import { IconButton } from '../icon-button/icon-button';
import { List, ListItem, ListSection } from './list';

const TEAM = [
  {
    id: 'lin',
    name: '林清和',
    role: '首席交互设计师',
    dept: '设计中心',
    updated: '刚刚活跃',
    tone: 'gold' as const,
    ring: 'gold' as const,
  },
  {
    id: 'zhou',
    name: '周以安',
    role: '前端架构师',
    dept: '基础平台',
    updated: '12 分钟前',
    tone: 'sage' as const,
  },
  {
    id: 'shen',
    name: '沈知微',
    role: '视觉设计专家',
    dept: '设计中心',
    updated: '1 小时前',
    tone: 'wine' as const,
  },
  {
    id: 'chen',
    name: '陈默',
    role: '性能工程负责人',
    dept: '基础平台',
    updated: '昨天',
    tone: 'ink' as const,
  },
];

const meta = {
  title: 'Data Display/List',
  component: List,
  args: {
    bordered: true,
    divided: true,
    interactive: true,
    dense: false,
    loading: false,
    empty: false,
  },
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const Demo = () => {
      const [selected, setSelected] = useState('lin');
      return (
        <List
          {...args}
          header={
            <>
              <span>项目成员列表</span>
              <span className="text-xs font-normal text-fg-faint">共 {TEAM.length} 人</span>
            </>
          }
          footer="点击成员行切换选中态"
        >
          {TEAM.map((m) => (
            <ListItem
              key={m.id}
              selected={selected === m.id}
              onClick={() => setSelected(m.id)}
              leading={<Avatar name={m.name} size="sm" tone={m.tone} ring={m.ring} />}
              title={m.name}
              meta={m.dept}
              description={m.role}
              extra={m.updated}
              actions={
                <IconButton
                  variant="ghost"
                  size="sm"
                  aria-label={`给 ${m.name} 发消息`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Mail className="size-4" />
                </IconButton>
              }
            />
          ))}
        </List>
      );
    };
    return <Themes>{() => <Demo />}</Themes>;
  },
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-5">
          <div>
            <p className="m-0 mb-2 text-xs font-semibold text-fg-muted">吸顶分组列表（可滚动）</p>
            <div className="h-[240px] overflow-y-auto rounded-control">
              <List bordered divided stickyHeaders interactive>
                <ListSection title="设计中心" extra="2 人">
                  {TEAM.filter((m) => m.dept === '设计中心').map((m) => (
                    <ListItem
                      key={m.id}
                      leading={<Avatar name={m.name} size="sm" tone={m.tone} ring={m.ring} />}
                      title={m.name}
                      description={m.role}
                      extra={m.updated}
                      actions={
                        <IconButton variant="ghost" size="sm" aria-label="更多操作">
                          <MoreHorizontal className="size-4" />
                        </IconButton>
                      }
                    />
                  ))}
                </ListSection>
                <ListSection title="基础平台" extra="2 人">
                  {TEAM.filter((m) => m.dept === '基础平台').map((m) => (
                    <ListItem
                      key={m.id}
                      leading={<Avatar name={m.name} size="sm" tone={m.tone} />}
                      title={m.name}
                      description={m.role}
                      extra={m.updated}
                    />
                  ))}
                </ListSection>
              </List>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <List bordered dense loading loadingRows={3} header="骨架加载态" />
            <List
              bordered
              empty
              emptyTitle="暂无待办成员"
              emptyDescription="邀请团队成员加入后将展示在这里"
              emptyAction={
                <Button size="sm" variant="soft">
                  邀请成员
                </Button>
              }
              header="空状态"
            />
          </div>
        </div>
      )}
    </Themes>
  ),
};
