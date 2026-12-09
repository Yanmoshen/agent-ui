import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListChecks } from 'lucide-react';
import { Button } from '../button/button';
import { StatusGlyph } from '../status-glyph/status-glyph';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

const meta = {
  title: 'Components/Card',
  component: Card,
  argTypes: {
    elevation: { control: 'inline-radio', options: [1, 2, 3] },
    interactive: { control: 'boolean' },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { className: 'max-w-sm' },
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>新建智能体</CardTitle>
        <StatusGlyph status="draft" label="草稿" />
      </CardHeader>
      <CardContent>
        <p className="m-0 text-[13px] text-fg-muted">卡片用发丝线加多层柔影，顶边有一道高光。</p>
      </CardContent>
      <CardFooter>
        <Button variant="ghost">取消</Button>
        <Button>创建</Button>
      </CardFooter>
    </Card>
  ),
};

export const Overview: Story = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
      {([1, 2, 3] as const).map((elevation) => (
        <Card key={elevation} elevation={elevation}>
          <CardHeader className="mb-1">
            <CardTitle>elevation {elevation}</CardTitle>
          </CardHeader>
          <CardDescription>shadow-elev-{elevation}</CardDescription>
        </Card>
      ))}
      <Card interactive>
        <div className="flex items-center gap-2 text-xs font-medium text-fg-muted">
          <span className="grid size-6 place-items-center rounded-[7px] bg-soft text-ink inset-shadow-highlight-soft">
            <ListChecks className="size-3.5" />
          </span>
          今日任务
        </div>
        <div className="mt-2.5 mb-1.5 text-[26px] leading-none font-[650] tracking-[-0.035em] nums">
          128
        </div>
        <CardDescription>interactive：悬停会抬起</CardDescription>
      </Card>
      <Card className="col-span-full">
        <CardHeader>
          <div>
            <CardTitle>带描述和页脚</CardTitle>
            <CardDescription>
              CardHeader · CardTitle · CardDescription · CardContent · CardFooter
            </CardDescription>
          </div>
          <StatusGlyph status="success" label="在线" />
        </CardHeader>
        <CardContent className="text-[13px] text-fg-muted">
          内容区不额外加内边距，卡片本身 18px。
        </CardContent>
        <CardFooter>
          <Button variant="ghost">取消</Button>
          <Button variant="soft">存为草稿</Button>
          <Button>创建</Button>
        </CardFooter>
      </Card>
    </div>
  ),
};
