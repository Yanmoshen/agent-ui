import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Lab, Themes } from '../../showcase/story-kit';
import { Tabs, TabsContent, TabsList, TabsPanels, TabsTrigger } from './tabs';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  args: { defaultValue: 'overview', variant: 'underline' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

function Project(props: React.ComponentProps<typeof Tabs>) {
  return (
    <Tabs defaultValue="overview" {...props}>
      <TabsList aria-label="项目">
        <TabsTrigger value="overview">概览</TabsTrigger>
        <TabsTrigger value="components" count={259}>
          组件
        </TabsTrigger>
        <TabsTrigger value="changelog">更新日志</TabsTrigger>
        <TabsTrigger value="discussion" count={12}>
          讨论
        </TabsTrigger>
      </TabsList>
      <TabsPanels className="text-[12.5px] text-fg-muted">
        <TabsContent value="overview">
          <b className="text-fg">agent-ui</b> 是一套通用 React 组件库，烫金主题，259
          个组件，开箱即用。
        </TabsContent>
        <TabsContent value="components">
          基础 21 · 布局 10 · 表单 24 · 反馈 13 · 导航 16 · 效果 70 · 数据 53……
        </TabsContent>
        <TabsContent value="changelog">
          <b className="text-fg">2.0</b>：新增反馈和导航两类组件，进度条改成从左到右越来越深。
        </TabsContent>
        <TabsContent value="discussion">
          12 条讨论，最新一条：“命令面板能不能支持拼音？”——已支持。
        </TabsContent>
      </TabsPanels>
    </Tabs>
  );
}

function Views() {
  return (
    <Tabs defaultValue="card" variant="pill">
      <TabsList aria-label="视图">
        <TabsTrigger value="list">列表</TabsTrigger>
        <TabsTrigger value="card">卡片</TabsTrigger>
        <TabsTrigger value="calendar">日历</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

function Demo() {
  return (
    <Cell
      n="01"
      title="标签页"
      en="Tabs"
      hint="金色下划线像橡皮筋一样拉过去：往右切时右端先到、左端再跟上。内容从切换的方向滑进来，高度固定不跳。另一种是凸起的滑块样式。方向键也能切。"
    >
      <Project />
      <div className="mt-[14px] flex flex-col gap-[10px]">
        <Lab>滑块样式</Lab>
        <Views />
      </div>
    </Cell>
  );
}

export const Playground: Story = { render: (args) => <Project {...args} /> };

/** Prototype card 01: the rubber-band underline with counts, and the raised pill. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Dark: Story = { render: () => <Demo />, globals: { theme: 'dark' } };
