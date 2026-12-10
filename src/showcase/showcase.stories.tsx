import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Clock,
  FileText,
  Globe,
  LayoutGrid,
  LineChart,
  List,
  Mail,
  Plus,
  Search,
  Send,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/alert/alert';
import { Badge } from '../components/badge/badge';
import { Button } from '../components/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/card/card';
import { Checkbox } from '../components/checkbox/checkbox';
import { EmptyState } from '../components/empty-state/empty-state';
import { FormField } from '../components/form-field/form-field';
import {
  CountdownButton,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../components/input-group/input-group';
import { MultiSelect } from '../components/multi-select/multi-select';
import { NumberInput } from '../components/number-input/number-input';
import { PasswordInput } from '../components/password-input/password-input';
import { Progress } from '../components/progress/progress';
import { Select, SelectItem } from '../components/select/select';
import { Skeleton } from '../components/skeleton/skeleton';
import { Slider } from '../components/slider/slider';
import { TagInput } from '../components/tag-input/tag-input';
import { ToggleGroup, ToggleGroupItem } from '../components/toggle-group/toggle-group';
import { BellIcon, SettingsIcon, UserIcon } from '../components/icon/icon';
import { IconButton } from '../components/icon-button/icon-button';
import { Input } from '../components/input/input';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../components/segmented-control/segmented-control';
import { StatusGlyph, type StatusGlyphStatus } from '../components/status-glyph/status-glyph';
import { Switch } from '../components/switch/switch';
import { Textarea } from '../components/textarea/textarea';
import { ThemeToggle } from '../components/theme-toggle/theme-toggle';
import {
  Toast,
  ToastAction,
  ToastDescription,
  ToastIcon,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '../components/toast/toast';
import { AppHeaderNav, AppHeaderNavLink } from '../components/app-header/app-header';
import {
  AppShell,
  AppShellBurger,
  AppShellHeader,
  AppShellMain,
  AppShellNavbar,
  useAppShell,
} from '../components/app-shell/app-shell';
import { Grid } from '../components/grid/grid';
import { Masonry } from '../components/masonry/masonry';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
} from '../components/sidebar/sidebar';
import { CommandPalette } from '../components/command-palette/command-palette';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuUserHeader,
} from '../components/dropdown-menu/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsPanels, TabsTrigger } from '../components/tabs/tabs';
import { Tooltip, TooltipProvider } from '../components/tooltip/tooltip';
import { Collapse } from '../lib/collapse';
import { CMD_LABELS, commandGroups, commandPages } from './command-data';
import { LogoutIcon } from './nav-icons';
import { cn } from '../lib/cn';
import { GalleryCard } from './gallery';

const meta = {
  title: 'Showcase/Dashboard',
  parameters: { layout: 'fullscreen' },
  tags: ['!autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ------------------------------------------------------------------ */
/* small pieces that are page content, not library components          */
/* ------------------------------------------------------------------ */

function Sparkline({ d, end }: { d: string; end: [number, number] }) {
  return (
    <svg viewBox="0 0 72 26" className="h-[26px] w-[72px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="aui-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-gold)" stopOpacity=".5" />
          <stop offset="1" stopColor="var(--color-gold)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#aui-spark)" d={`${d} L72 26 L0 26Z`} />
      <path
        d={d}
        className="fill-none stroke-gold-deep stroke-[1.75] dark:stroke-gold"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={end[0]} cy={end[1]} r="5" className="fill-gold-deep opacity-25 dark:fill-gold" />
      <circle cx={end[0]} cy={end[1]} r="2.2" className="fill-gold-deep dark:fill-gold" />
    </svg>
  );
}

const Delta = ({ down, children }: { down?: boolean; children: React.ReactNode }) => (
  <span
    className={cn(
      'rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold nums',
      down ? 'bg-danger-bg text-danger' : 'bg-success-bg text-success',
    )}
  >
    {children}
  </span>
);

const ChipIcon = ({ children }: { children: React.ReactNode }) => (
  <span className="grid size-6 place-items-center rounded-[7px] bg-soft text-ink inset-shadow-highlight-soft [&_svg]:size-3.5">
    {children}
  </span>
);

/* ------------------------------------------------------------------ */

function StatCards() {
  const stats = [
    {
      label: '今日任务',
      icon: <List />,
      value: '128',
      delta: <Delta>↑ 12%</Delta>,
      spark: 'M0 21 C8 19 12 15 18 16 S28 12 34 11 S46 13 52 8 S64 5 72 4',
      end: [72, 4] as [number, number],
    },
    {
      label: '成功率',
      icon: <Target />,
      value: '96.4%',
      delta: <Delta>↑ 0.8%</Delta>,
      spark: 'M0 15 C8 14 12 12 18 13 S28 10 34 10 S46 9 52 8 S64 6 72 6',
      end: [72, 6] as [number, number],
    },
    {
      label: '平均耗时',
      icon: <Clock />,
      value: '3.2s',
      delta: <Delta down>↑ 0.4s</Delta>,
      spark: 'M0 17 C8 18 12 14 18 15 S28 13 34 14 S46 10 52 11 S64 9 72 8',
      end: [72, 8] as [number, number],
    },
  ];
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
      {stats.map((s) => (
        <Card key={s.label} interactive>
          <div className="flex items-center gap-2 text-xs font-medium text-fg-muted">
            <ChipIcon>{s.icon}</ChipIcon>
            {s.label}
          </div>
          <div className="mt-2.5 mb-1.5 text-[26px] leading-none font-[650] tracking-[-0.035em] nums">
            {s.value}
          </div>
          <div className="flex items-center justify-between gap-2">
            {s.delta}
            <Sparkline d={s.spark} end={s.end} />
          </div>
        </Card>
      ))}
      <Card interactive>
        <div className="flex items-center gap-2 text-xs font-medium text-fg-muted">
          <ChipIcon>
            <LineChart />
          </ChipIcon>
          本月 Token
        </div>
        <div className="mt-2.5 mb-1.5 text-[26px] leading-none font-[650] tracking-[-0.035em] nums">
          1.2M
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-fg-muted nums">额度 2M · 已用 60%</span>
          <Progress value={60} aria-label="本月 Token 用量" />
        </div>
      </Card>
    </section>
  );
}

type Status = 'run' | 'ok' | 'wait' | 'fail';
const tasks: {
  title: string;
  sub: string;
  status: Status;
  time: string;
  icon: React.ReactNode;
  progress?: number;
}[] = [
  {
    title: '整理本周会议纪要',
    sub: '周报助手 · 读取第 4/6 份文档',
    status: 'run',
    time: '刚刚',
    icon: <FileText />,
    progress: 66,
  },
  {
    title: '调研竞品定价',
    sub: '研究员 · 已搜索 14 个网页',
    status: 'run',
    time: '2 分钟前',
    icon: <Globe />,
    progress: 38,
  },
  {
    title: '回复客户邮件草稿',
    sub: '客服助手 · 3 封草稿待确认',
    status: 'ok',
    time: '15 分钟前',
    icon: <Mail />,
  },
  {
    title: '生成月度数据报表',
    sub: '数据分析师 · 排在第 2 位',
    status: 'wait',
    time: '20 分钟前',
    icon: <LineChart />,
  },
  {
    title: '同步知识库到向量库',
    sub: '同步器 · 连接超时',
    status: 'fail',
    time: '1 小时前',
    icon: <BookOpen />,
  },
  {
    title: '翻译产品说明书',
    sub: '翻译官 · 12 页，中译英',
    status: 'ok',
    time: '2 小时前',
    icon: <FileText />,
  },
];
const statusGlyph: Record<Status, { status: StatusGlyphStatus; label: string }> = {
  run: { status: 'running', label: '运行中' },
  ok: { status: 'success', label: '成功' },
  wait: { status: 'queued', label: '排队中' },
  fail: { status: 'error', label: '失败' },
};

function TaskList() {
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // switching the filter "fetches" for a moment: the skeleton holds the list's shape meanwhile
  const pick = (value: string) => {
    setFilter(value);
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLoading(false), 700);
  };
  const shown = tasks.filter((t) => filter === 'all' || t.status === filter);
  const skeleton = (
    <div className="flex flex-col">
      {shown.map((t, i) => (
        <div key={t.title} className="flex items-center gap-3 py-[9px]">
          <Skeleton width={34} height={34} radius={9} delay={i * 60} />
          <Skeleton.Text
            lines={2}
            width="58%"
            lastLineWidth="36%"
            delay={i * 60}
            className="min-w-0 flex-1"
          />
        </div>
      ))}
    </div>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>最近任务</CardTitle>
        <SegmentedControl aria-label="任务筛选" value={filter} onValueChange={pick}>
          <SegmentedControlItem value="all">全部</SegmentedControlItem>
          <SegmentedControlItem value="run">运行中</SegmentedControlItem>
          <SegmentedControlItem value="ok">已完成</SegmentedControlItem>
          <SegmentedControlItem value="fail">失败</SegmentedControlItem>
        </SegmentedControl>
      </CardHeader>
      <Skeleton.Swap loaded={!loading} skeleton={skeleton}>
        <CardContent className="-mx-2 flex flex-col">
          {shown.map((t, i) => (
            <div
              key={t.title}
              className={cn(
                'group/row relative flex items-center gap-3 rounded-[10px] px-2 py-[9px] transition-colors duration-180 hover:bg-hover',
                i > 0 &&
                  'before:absolute before:top-0 before:right-2 before:left-[52px] before:h-px before:bg-hair hover:before:opacity-0',
              )}
            >
              <span
                className={cn(
                  'grid size-[34px] shrink-0 place-items-center rounded-[9px] [&_svg]:size-4',
                  t.status === 'run'
                    ? 'bg-linear-160 from-gold/55 to-gold/20 text-soft-fg'
                    : 'bg-surface-2 text-fg-muted',
                  'shadow-[inset_0_0_0_1px_var(--color-hair),inset_0_1px_0_var(--color-highlight-soft)]',
                )}
              >
                {t.icon}
              </span>
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[13px] font-[550]">{t.title}</b>
                <small className="block truncate text-xs text-fg-muted">{t.sub}</small>
                {t.progress != null ? (
                  <Progress
                    value={t.progress}
                    size="sm"
                    active
                    aria-label={`${t.title}进度`}
                    className="mt-1.5 max-w-[220px]"
                  />
                ) : null}
              </div>
              <StatusGlyph {...statusGlyph[t.status]} />
              <time className="min-w-[52px] text-right text-xs whitespace-nowrap text-fg-faint nums">
                {t.time}
              </time>
            </div>
          ))}
        </CardContent>
      </Skeleton.Swap>
      <a
        href="#tasks"
        className="group/link mt-2.5 inline-flex items-center gap-1 text-xs font-[550] text-ink no-underline"
      >
        查看全部任务
        <ArrowRight className="size-[13px] transition-transform duration-200 group-hover/link:translate-x-[3px]" />
      </a>
    </Card>
  );
}

const KNOWLEDGE = [
  { value: 'wiki', label: '团队 Wiki' },
  { value: 'meetings', label: '会议纪要' },
  { value: 'tasks', label: '任务看板' },
  { value: 'mail', label: '邮件归档' },
  { value: 'drive', label: '共享网盘' },
] as const;

function RunSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>运行设置</CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-3">
        <FormField label="知识库" hint="智能体回答时会引用这些来源">
          <MultiSelect
            options={KNOWLEDGE}
            defaultValue={['wiki', 'meetings']}
            placeholder="选择知识库"
          />
        </FormField>
        <FormField label="关键词" optional optionalLabel="选填" hint="回车或逗号添加">
          <TagInput defaultValue={['周报', '进度']} placeholder="添加关键词" />
        </FormField>
        <FormField label="创造力">
          <Slider
            defaultValue={[40]}
            max={100}
            step={10}
            marks={[0, 50, 100]}
            aria-label="创造力"
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="最多轮次">
            <NumberInput defaultValue={8} min={1} max={50} />
          </FormField>
          <FormField label="输出格式">
            <ToggleGroup type="single" defaultValue="md" aria-label="输出格式">
              <ToggleGroupItem value="md">文档</ToggleGroupItem>
              <ToggleGroupItem value="table">表格</ToggleGroupItem>
              <ToggleGroupItem value="mail">邮件</ToggleGroupItem>
            </ToggleGroup>
          </FormField>
        </div>
      </div>
    </Card>
  );
}

function SecuritySettings() {
  const [pw, setPw] = useState('');
  const short = pw.length > 0 && pw.length < 8;
  return (
    <Card>
      <CardHeader>
        <CardTitle>账号安全</CardTitle>
      </CardHeader>
      <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
        <FormField label="手机号" hint="用于接收验证码">
          <InputGroup>
            <InputGroupAddon>+86</InputGroupAddon>
            <InputGroupInput inputMode="tel" placeholder="手机号" />
            <CountdownButton
              label="获取验证码"
              countdownLabel={(s) => `${s} 秒后重发`}
              resendLabel="重新发送"
            />
          </InputGroup>
        </FormField>
        <FormField label="新密码" required error={short ? '至少 8 位' : undefined}>
          <PasswordInput
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="至少 8 位"
            showStrength
            strengthTitle="强度："
            strengthLabels={['未输入', '弱', '一般', '良好', '强']}
          />
        </FormField>
      </form>
    </Card>
  );
}

function NewAgentForm() {
  const [web, setWeb] = useState(true);
  const [memory, setMemory] = useState(false);
  const [tools, setTools] = useState({ read: true, write: true, mail: false });
  return (
    <Card>
      <CardHeader>
        <CardTitle>新建智能体</CardTitle>
        <StatusGlyph status="draft" label="草稿" />
      </CardHeader>
      <form className="flex flex-col gap-3.5" onSubmit={(e) => e.preventDefault()}>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-[550]">名称</span>
          <Input defaultValue="周报助手" />
        </label>
        <FormField label="模型">
          <Select defaultValue="balanced" aria-label="模型">
            <SelectItem value="fast" description="响应最快，适合简单任务">
              快速
            </SelectItem>
            <SelectItem value="balanced" description="速度和质量兼顾">
              均衡 · 推荐
            </SelectItem>
            <SelectItem value="deep" description="复杂推理，耗时更长">
              深度
            </SelectItem>
          </Select>
        </FormField>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-[550]" id="depth-label">
            思考深度
          </span>
          <SegmentedControl aria-labelledby="depth-label" fullWidth defaultValue="balanced">
            <SegmentedControlItem value="fast">快速</SegmentedControlItem>
            <SegmentedControlItem value="balanced">均衡</SegmentedControlItem>
            <SegmentedControlItem value="deep">深度</SegmentedControlItem>
          </SegmentedControl>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-[550]">提示词</span>
          <Textarea
            placeholder="描述这个智能体要做什么…"
            defaultValue="每周五下午汇总本周会议纪要和任务进展，生成一页周报。"
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          <div>
            <b className="block text-[13px] font-[550]">联网搜索</b>
            <small className="text-xs text-fg-muted">允许查找公开网页</small>
          </div>
          <Switch aria-label="联网搜索" checked={web} onCheckedChange={setWeb} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <b className="block text-[13px] font-[550]">长期记忆</b>
            <small className="text-xs text-fg-muted">记住之前的对话</small>
          </div>
          <Switch aria-label="长期记忆" checked={memory} onCheckedChange={setMemory} />
        </div>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ['read', '读文档'],
              ['write', '写文档'],
              ['mail', '发邮件'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 text-[13px] select-none"
            >
              <Checkbox
                checked={tools[key]}
                onCheckedChange={(v) => setTools((t) => ({ ...t, [key]: v === true }))}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-0.5">
          <Button variant="ghost">取消</Button>
          <Button variant="soft">存为草稿</Button>
          <Button type="submit">创建</Button>
        </div>
      </form>
    </Card>
  );
}

function ChatPreview() {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>对话预览 · 周报助手</CardTitle>
        <StatusGlyph status="success" label="在线" />
      </CardHeader>
      <div className="flex flex-col gap-3 p-0.5">
        <div className="flex max-w-[88%] flex-row-reverse items-end gap-2 self-end">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foil text-xs font-semibold text-on-gold inset-shadow-foil">
            我
          </span>
          <div className="rounded-[14px] rounded-br-[5px] bg-foil px-[13px] py-[9px] text-[13px] leading-[1.6] text-on-gold shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_2px_8px_-2px_rgba(201,148,38,.4)]">
            帮我把这周的会议纪要整理成周报
          </div>
        </div>
        <div className="flex max-w-[88%] items-end gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-fg-muted shadow-[inset_0_0_0_1px_var(--color-hair)]">
            <Bot className="size-4" />
          </span>
          <div className="rounded-[14px] rounded-bl-[5px] bg-surface-2 px-[13px] py-[9px] text-[13px] leading-[1.6] shadow-[inset_0_0_0_1px_var(--color-hair),inset_0_1px_0_var(--color-highlight-soft)]">
            <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-[6px] bg-field px-2 py-[3px] text-xs text-fg-muted shadow-[0_0_0_1px_var(--color-hair)]">
              <FileText className="size-[13px] text-ink" />
              读取了 6 份会议纪要
            </span>
            <br />
            好的，本周共 6
            场会议。重点有三件：新版定价下周上线、组件库进入开发、客户回访安排在周四。要我按项目分组吗？
          </div>
        </div>
      </div>
      {/* composer: one sunken well holding a bare Input and the send button */}
      <div className="mt-3.5 flex items-center gap-1.5 rounded-[10px] bg-field py-1 pr-1 pl-3 shadow-field transition-shadow focus-within:shadow-field-focus">
        <Input
          placeholder="输入消息，回车发送…"
          aria-label="消息"
          className="h-7 flex-1 rounded-none bg-transparent px-0 shadow-none hover:shadow-none focus:shadow-none focus-visible:shadow-none"
        />
        <Button iconOnly size="sm" aria-label="发送">
          <Send />
        </Button>
      </div>
    </Card>
  );
}

const alerts = [
  { tone: 'info', title: '新模型可用', text: '“深度”模式现在支持更长的上下文。' },
  { tone: 'success', title: '同步完成', text: '知识库新增 32 篇文档。' },
  { tone: 'warning', title: '额度提醒', text: '本月 Token 已用 60%。' },
  { tone: 'danger', title: '同步失败', text: '向量库连接超时，请稍后重试。' },
] as const;

function Notifications() {
  const [read, setRead] = useState<ReadonlySet<string>>(() => new Set());
  const allRead = alerts.every((a) => read.has(a.title));
  const unread = alerts.filter((a) => !read.has(a.title)).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>通知</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          disabled={allRead}
          onClick={() => setRead(new Set(alerts.map((a) => a.title)))}
        >
          全部已读
        </Button>
      </CardHeader>
      <Tabs defaultValue="inbox">
        <TabsList aria-label="通知分类" className="mb-2">
          <TabsTrigger value="inbox" count={unread}>
            消息
          </TabsTrigger>
          <TabsTrigger value="usage">用量</TabsTrigger>
        </TabsList>
        <TabsPanels>
          <TabsContent value="inbox">
            <div className="flex flex-col">
              {alerts.map((a) => (
                <Alert
                  key={a.title}
                  tone={a.tone}
                  title={a.title}
                  description={a.text}
                  dismissible
                  dismissLabel={`关闭「${a.title}」`}
                  animateIn={false}
                  open={!read.has(a.title)}
                  onOpenChange={(open) => {
                    if (!open) setRead((r) => new Set(r).add(a.title));
                  }}
                  className="mb-2"
                />
              ))}
              <Collapse open={allRead}>
                <EmptyState
                  illustration="empty"
                  title="没有新通知"
                  description="有新消息时会出现在这里。"
                  actions={
                    <Button variant="soft" size="sm" onClick={() => setRead(new Set())}>
                      再看一遍
                    </Button>
                  }
                />
              </Collapse>
            </div>
          </TabsContent>
          <TabsContent value="usage">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs">
                <span className="text-fg-muted">存储空间</span>
                <b className="font-semibold nums">3.6 / 5 GB</b>
              </div>
              <Progress value={72} aria-label="存储空间用量" />
              <div className="mt-2 flex justify-between text-xs">
                <span className="text-fg-muted">本月 Token</span>
                <b className="font-semibold nums">300 / 500 万</b>
              </div>
              <Progress value={60} aria-label="本月 Token 用量" />
            </div>
          </TabsContent>
        </TabsPanels>
      </Tabs>
    </Card>
  );
}

const SB_LABELS = { collapse: '收起', expand: '展开', nav: '主导航', drawer: '导航' };
const SHELL_LABELS = { openNav: '打开菜单', closeNav: '关闭菜单', drawer: '导航' };

function DashSidebar() {
  const nav = [
    { value: 'overview', label: '概览', icon: <LayoutGrid /> },
    { value: 'agents', label: '智能体', icon: <Bot />, count: 6 },
    { value: 'tasks', label: '任务', icon: <List />, count: 24 },
    { value: 'knowledge', label: '知识库', icon: <BookOpen /> },
    { value: 'settings', label: '设置', icon: <SlidersHorizontal /> },
  ];
  return (
    <Sidebar defaultValue="overview" width={200} labels={SB_LABELS} className="group/sb">
      <SidebarHeader
        icon={
          <span className="grid size-7 flex-none place-items-center rounded-control bg-foil text-sm font-bold text-on-gold shadow-btn">
            A
          </span>
        }
      >
        <span className="animate-foil text-foil text-[15px] font-[650] tracking-[-0.01em]">
          agent-ui
        </span>
      </SidebarHeader>
      <SidebarContent label="主导航">
        <SidebarGroup label="工作台" collapsible={false}>
          {nav.map((n) => (
            <SidebarItem
              key={n.value}
              value={n.value}
              href={`#${n.value}`}
              icon={n.icon}
              badge={n.count}
              onClick={(e) => e.preventDefault()}
            >
              {n.label}
            </SidebarItem>
          ))}
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="relative mb-2 flex flex-col gap-1.5 overflow-hidden rounded-card bg-linear-160 from-gold/38 to-gold/12 p-3.5 shadow-[inset_0_0_0_1px_rgba(226,178,76,.35),inset_0_1px_0_var(--color-highlight-soft)] group-data-collapsed/sb:hidden">
          <b className="text-foil text-[13px]">升级到团队版</b>
          <p className="m-0 mb-1 text-xs text-fg-muted">
            多人协作、共享知识库，每月 500 万 Token。
          </p>
          <Button size="sm" className="self-start">
            了解更多
          </Button>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="我的工作区"
              className="flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-control border-0 bg-transparent px-1 py-1.5 text-left font-aui text-fg outline-none hover:bg-hover focus-visible:shadow-[0_0_0_2px_var(--color-focus)]"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foil text-xs font-semibold text-on-gold inset-shadow-foil">
                我
              </span>
              <span className="aui-sb-label text-[13px] leading-[1.3] font-[550]">
                我的工作区
                <span className="block text-xs font-normal text-fg-muted">个人版</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start">
            <DropdownMenuUserHeader avatar="我" name="我的工作区" detail="个人版 · 3 个智能体" />
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<UserIcon />}>个人资料</DropdownMenuItem>
            <DropdownMenuItem icon={<SettingsIcon />} shortcut={['Ctrl', ',']}>
              设置
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<LogoutIcon />} danger>
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function DashHeader({ onSearch }: { onSearch: () => void }) {
  const mode = useAppShell()?.mode;
  return (
    <AppShellHeader className="gap-2 px-3 sm:px-5">
      <AppShellBurger />
      {mode === 'phone' ? (
        <span className="grid size-7 flex-none place-items-center rounded-control bg-foil text-sm font-bold text-on-gold shadow-btn">
          A
        </span>
      ) : null}
      <AppHeaderNav defaultValue="overview" label="页面" className="hidden md:flex">
        {(
          [
            ['overview', '概览'],
            ['agents', '智能体'],
            ['tasks', '任务'],
            ['knowledge', '知识库'],
          ] as const
        ).map(([v, l]) => (
          <AppHeaderNavLink key={v} value={v} href={`#${v}`} onClick={(e) => e.preventDefault()}>
            {l}
          </AppHeaderNavLink>
        ))}
      </AppHeaderNav>
      <TooltipProvider>
        <div className="ml-auto flex items-center gap-2">
          {mode === 'phone' ? (
            <Tooltip content="搜索" shortcut="Ctrl K">
              <IconButton
                aria-label="搜索（打开命令面板）"
                aria-haspopup="dialog"
                onClick={onSearch}
              >
                <Search />
              </IconButton>
            </Tooltip>
          ) : (
            <Input
              readOnly
              startIcon={<Search />}
              shortcut="Ctrl K"
              placeholder="搜索…"
              aria-label="搜索（打开命令面板）"
              aria-haspopup="dialog"
              className="w-[210px] cursor-pointer"
              onClick={onSearch}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSearch();
                }
              }}
            />
          )}
          <Tooltip content="通知" shortcut="3 条未读">
            <Badge count={3} label="3 条未读通知">
              <IconButton aria-label="通知">
                <BellIcon />
              </IconButton>
            </Badge>
          </Tooltip>
          <Tooltip content="切换主题">
            <ThemeToggle attribute="class" label="暗色主题" />
          </Tooltip>
        </div>
      </TooltipProvider>
    </AppShellHeader>
  );
}

function Gallery() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>最近生成</CardTitle>
        <span className="text-xs text-fg-muted">瀑布流 · 按宽度自动分列</span>
      </CardHeader>
      <CardContent>
        <Masonry columns={{ base: 2, sm: 3, lg: 4 }} gap={{ base: 8, lg: 12 }}>
          {Array.from({ length: 10 }, (_, i) => (
            <GalleryCard key={i} n={i} />
          ))}
        </Masonry>
      </CardContent>
    </Card>
  );
}

function DashboardPage() {
  const [palette, setPalette] = useState(false);
  return (
    <ToastProvider duration={Infinity}>
      <AppShell
        navbarWidth={200}
        asideVisible={false}
        headerHeight={56}
        drawerWidth={240}
        labels={SHELL_LABELS}
        className="font-aui text-[14px] text-fg bg-ambient"
      >
        <DashHeader onSearch={() => setPalette(true)} />
        <AppShellNavbar>
          <DashSidebar />
        </AppShellNavbar>
        <AppShellMain
          viewportClassName="px-4 pb-6 sm:px-6"
          scrollAreaProps={{ viewportProps: { 'aria-label': '工作台内容' } }}
        >
          <div className="flex min-w-0 flex-col gap-[18px]">
            <header className="flex flex-wrap items-end justify-between gap-3 pt-6">
              <div>
                <h1 className="m-0 text-2xl leading-[1.2] font-[650] tracking-[-0.03em]">下午好</h1>
                <p className="m-0 mt-1 flex items-center gap-2 text-[13px] text-fg-muted">
                  <span className="size-[7px] animate-breathe rounded-full bg-live shadow-[0_0_0_3px_rgba(47,180,99,.18)] motion-reduce:animate-none" />
                  3 个智能体正在运行
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="soft">邀请成员</Button>
                <Button>
                  <Plus />
                  新建智能体
                </Button>
              </div>
            </header>

            <StatCards />

            <Grid columns={{ base: 1, lg: 2 }} gap={12}>
              <TaskList />
              <NewAgentForm />
              <RunSettings />
              <SecuritySettings />
              <ChatPreview />
              <Notifications />
            </Grid>

            <Gallery />

            <CommandPalette
              open={palette}
              onOpenChange={setPalette}
              hotkey
              groups={commandGroups()}
              pages={commandPages((t) => {
                const dark =
                  t === 'dark' ||
                  (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
                document.documentElement.classList.toggle('dark', dark);
              })}
              labels={CMD_LABELS}
            />
            <ToastViewport className="static max-w-none items-end p-0" label="通知 ({hotkey})" />
            <Toast open variant="success">
              <ToastIcon />
              <div className="min-w-0 flex-1">
                <ToastTitle>智能体「周报助手」已保存</ToastTitle>
                <ToastDescription>改动已同步到团队空间</ToastDescription>
              </div>
              <ToastAction altText="撤销保存">撤销</ToastAction>
            </Toast>
          </div>
        </AppShellMain>
      </AppShell>
    </ToastProvider>
  );
}

/** The reference demo page rebuilt from the library's components. Use the toolbar to switch light/dark. */
export const Dashboard: Story = {
  render: () => <DashboardPage />,
};
