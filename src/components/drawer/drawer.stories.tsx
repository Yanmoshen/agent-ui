import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FilterLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  type DrawerSide,
} from './drawer';

const meta = {
  title: 'Components/Drawer',
  component: DrawerContent,
  args: { side: 'right' },
} satisfies Meta<typeof DrawerContent>;

export default meta;
type Story = StoryObj<typeof meta>;

const CHIPS = [
  ['按钮', 34],
  ['表单', 13],
  ['图表', 33],
  ['文字效果', 34],
  ['悬停效果', 20],
  ['反馈', 13],
] as const;
const STATES = [
  ['已完成', 9],
  ['开发中', 21],
  ['样例中', 40],
] as const;

/** The footer count rolls up each time it changes (a story detail, not a Drawer feature). */
function RollingCount({ n }: { n: number }) {
  return (
    <span key={n} className="inline-block [animation:aui-fb-tick_.35s_var(--ease-spring)] nums">
      {n}
    </span>
  );
}

function FilterPanel({ side }: { side: DrawerSide }) {
  const [chips, setChips] = useState<string[]>(['按钮', '图表']);
  const [states, setStates] = useState<string[]>(['已完成', '样例中']);
  const total =
    CHIPS.filter(([c]) => chips.includes(c)).reduce((s, [, n]) => s + n, 0) +
    STATES.filter(([c]) => states.includes(c)).reduce((s, [, n]) => s + n, 0);
  const toggle = (list: string[], set: (v: string[]) => void, k: string) =>
    set(list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);
  return (
    <DrawerContent side={side} aria-describedby={undefined}>
      <DrawerHeader closeLabel="关闭">
        <DrawerTitle>
          筛选<small>可多选</small>
        </DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <h5 className="m-0 mb-2 text-[12px] font-semibold text-fg-muted">分类</h5>
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map(([c]) => (
            <Button
              key={c}
              size="sm"
              variant={chips.includes(c) ? 'soft' : 'ghost'}
              aria-pressed={chips.includes(c)}
              className={chips.includes(c) ? '' : 'bg-surface-2'}
              onClick={() => toggle(chips, setChips, c)}
            >
              {c}
            </Button>
          ))}
        </div>
        <h5 className="m-0 mt-[14px] mb-2 text-[12px] font-semibold text-fg-muted">状态</h5>
        <div className="flex flex-col gap-2">
          {STATES.map(([c, n]) => (
            <label key={c} className="flex cursor-pointer items-center gap-[9px] text-[13px]">
              <Checkbox
                checked={states.includes(c)}
                onCheckedChange={() => toggle(states, setStates, c)}
              />
              {c}
              <em className="ml-auto text-[12px] text-fg-faint not-italic">{n}</em>
            </label>
          ))}
        </div>
        <h5 className="m-0 mt-[14px] mb-2 text-[12px] font-semibold text-fg-muted">说明</h5>
        <p className="m-0 text-[12.5px] text-fg-muted">
          内容多的时候这里会自己滚动，标题和底部按钮固定不动。
        </p>
      </DrawerBody>
      <DrawerFooter>
        <Button
          variant="ghost"
          onClick={() => {
            setChips([]);
            setStates([]);
          }}
        >
          重置
        </Button>
        <DrawerClose asChild>
          <Button className="flex-1">
            查看 <RollingCount n={total} /> 个结果
          </Button>
        </DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  );
}

const Opener = ({
  side,
  children,
  variant = 'ghost',
  icon,
}: {
  side: DrawerSide;
  children: React.ReactNode;
  variant?: 'soft' | 'ghost';
  icon?: React.ReactNode;
}) => (
  <Drawer>
    <DrawerTrigger asChild>
      <Button variant={variant} icon={icon}>
        {children}
      </Button>
    </DrawerTrigger>
    <FilterPanel side={side} />
  </Drawer>
);

const Demo = () => (
  <Cell
    n="04"
    title="抽屉"
    en="Drawer"
    hint="从右、左、下三个方向滑出，悬浮圆角面板。点选筛选条件时，底部按钮上的结果数会滚动更新。底部抽屉可以按住把手往下拖，拖过一段就关上，拖不够会弹回去。"
  >
    <div className="flex flex-wrap items-center gap-2">
      <Opener side="right" variant="soft" icon={<FilterLineIcon />}>
        右侧
      </Opener>
      <Opener side="left">左侧</Opener>
      <Opener side="bottom">底部</Opener>
    </div>
  </Cell>
);

export const Playground: Story = {
  render: (args) => (
    <Opener side={args.side ?? 'right'} variant="soft">
      打开
    </Opener>
  ),
};

/** Prototype card 04: right, left and bottom (drag the handle down to dismiss). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

const OpenOn = ({ side }: { side: DrawerSide }) => (
  <Drawer defaultOpen>
    <FilterPanel side={side} />
  </Drawer>
);

export const OpenRight: Story = { render: () => <OpenOn side="right" /> };
export const OpenLeft: Story = { render: () => <OpenOn side="left" /> };
export const OpenBottom: Story = { render: () => <OpenOn side="bottom" /> };
export const OpenRightDark: Story = { ...OpenRight, globals: { theme: 'dark' } };
export const OpenBottomDark: Story = { ...OpenBottom, globals: { theme: 'dark' } };
