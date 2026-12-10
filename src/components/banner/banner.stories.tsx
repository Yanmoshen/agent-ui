import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  ClockLineIcon,
  MegaphoneIcon,
  RefreshLineIcon,
  TagLineIcon,
} from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control';
import { Banner, BannerLink, Countdown, type BannerVariant } from './banner';

const meta = {
  title: 'Components/Banner',
  component: Banner,
  args: { variant: 'foil', dismissible: true, dismissLabel: '关闭通知', label: '通知' },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

const content: Record<BannerVariant, React.ReactNode> = {
  foil: (
    <>
      <span>agent-ui 2.0 发布了，新增 259 个组件</span>
      <BannerLink href="#" onClick={(e) => e.preventDefault()}>
        看看更新
      </BannerLink>
    </>
  ),
  warning: <span>今晚 23:00 到 23:30 系统维护，期间无法保存</span>,
  promo: (
    <>
      <span>年度会员 7 折，还剩</span>
      <Countdown seconds={2 * 3600 + 14 * 60 + 33} aria-label="剩余时间" />
      <BannerLink href="#" onClick={(e) => e.preventDefault()}>
        立即升级
      </BannerLink>
    </>
  ),
};
const icons: Record<BannerVariant, React.ReactNode> = {
  foil: <MegaphoneIcon />,
  warning: <ClockLineIcon />,
  promo: <TagLineIcon />,
};

function PageMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[10px] bg-page shadow-[0_0_0_1px_var(--color-hair-strong),var(--aui-inset)]">
      {children}
      <div className="flex h-8 items-center gap-[14px] bg-surface px-3 text-[11.5px] text-fg-muted shadow-[0_1px_0_var(--color-hair)]">
        <b className="mr-auto text-[12px] text-fg">agent-ui</b>
        <span>文档</span>
        <span>组件</span>
        <span>更新日志</span>
      </div>
      <div className="px-[14px] pt-[14px] pb-4">
        <h4 className="m-0 mb-1 text-[14px] font-semibold">组件总览</h4>
        <p className="m-0 text-[12px] text-fg-muted">
          这里是页面正文。横幅收起时，这一块会平滑地往上移，不会突然跳一下。
        </p>
      </div>
    </div>
  );
}

function Demo() {
  const [kind, setKind] = useState<BannerVariant>('foil');
  const [open, setOpen] = useState(true);
  return (
    <Cell
      n="02"
      title="顶部横幅"
      en="Banner"
      hint="贴在页面最上面的通知。三种：烫金公告（悬停扫光）、维护提醒（斜纹）、限时活动（倒计时数字跳动）。关掉后页面平滑上移。"
    >
      <SegmentedControl
        aria-label="横幅样式"
        size="sm"
        value={kind}
        onValueChange={(v) => {
          setKind(v as BannerVariant);
          setOpen(true);
        }}
        className="mb-[14px]"
      >
        <SegmentedControlItem value="foil">公告</SegmentedControlItem>
        <SegmentedControlItem value="warning">维护</SegmentedControlItem>
        <SegmentedControlItem value="promo">限时活动</SegmentedControlItem>
      </SegmentedControl>
      <PageMock>
        <Banner
          key={kind}
          variant={kind}
          icon={icons[kind]}
          label="通知"
          dismissible
          dismissLabel="关闭通知"
          open={open}
          onOpenChange={setOpen}
        >
          {content[kind]}
        </Banner>
      </PageMock>
      <Button
        size="sm"
        variant="ghost"
        className="mt-[10px]"
        icon={<RefreshLineIcon />}
        onClick={() => setOpen(true)}
      >
        重新显示
      </Button>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <PageMock>
      <Banner {...args} icon={icons[args.variant ?? 'foil']}>
        {content[args.variant ?? 'foil']}
      </Banner>
    </PageMock>
  ),
};

/** Prototype card 02: foil, maintenance stripes and a dark promo with a ticking countdown. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** All three at once. */
export const Variants: Story = {
  render: () => (
    <div className="flex max-w-[560px] flex-col gap-3">
      {(['foil', 'warning', 'promo'] as const).map((v) => (
        <PageMock key={v}>
          <Banner variant={v} icon={icons[v]} dismissible dismissLabel="关闭通知" label="通知">
            {content[v]}
          </Banner>
        </PageMock>
      ))}
    </div>
  ),
};
