import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button/button';
import { CheckIcon, PlusIcon } from '../icon/icon';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  HoverCard,
  HoverCardAvatar,
  HoverCardBody,
  HoverCardContent,
  HoverCardCover,
  HoverCardTrigger,
} from './hover-card';

const meta = {
  title: 'Components/HoverCard',
  component: HoverCard,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof HoverCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const PEOPLE = {
  lin: {
    name: '林小满',
    handle: '@linxiaoman',
    bio: '产品设计师，正在做一套烫金主题的组件库，喜欢有故事感的动效。',
    initial: '林',
    works: '128',
    fans: '2.4k',
  },
  team: {
    name: 'agent-ui 团队',
    handle: '@agent-ui',
    bio: '通用 React 组件库，259 个组件，烫金主题，开箱即用。',
    initial: 'A',
    works: '259',
    fans: '8.1k',
  },
};

function Person({
  who,
  children,
  defaultOpen,
}: {
  who: keyof typeof PEOPLE;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const p = PEOPLE[who];
  const [following, setFollowing] = useState(false);
  return (
    <HoverCard defaultOpen={defaultOpen}>
      <HoverCardTrigger href="#" onClick={(e) => e.preventDefault()}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent aria-label="人物卡片">
        <HoverCardCover />
        <HoverCardAvatar>{p.initial}</HoverCardAvatar>
        <HoverCardBody>
          <div className="aui-hc-head">
            <span>
              <b>{p.name}</b>
              <small>{p.handle}</small>
            </span>
            <Button
              size="sm"
              variant={following ? 'soft' : 'solid'}
              icon={following ? <CheckIcon /> : <PlusIcon />}
              onClick={() => setFollowing(!following)}
            >
              {following ? '已关注' : '关注'}
            </Button>
          </div>
          <p>{p.bio}</p>
          <div className="aui-hc-stats">
            <span>
              <b>{p.works}</b>作品
            </span>
            <span>
              <b>{p.fans}</b>关注者
            </span>
          </div>
        </HoverCardBody>
      </HoverCardContent>
    </HoverCard>
  );
}

function Demo() {
  return (
    <Cell
      n="14"
      title="气泡卡片"
      en="HoverCard"
      hint="鼠标在名字上停一下，弹出人物卡片，顶部的金箔扫过一道光。鼠标可以移进卡片里点“关注”，离开一会儿才收起，不会一碰就没。键盘聚焦也能打开。"
    >
      <p className="m-0 text-[13px] leading-[1.9] text-fg-muted">
        这套组件的视觉由 <Person who="lin">@林小满</Person> 设计，图标和动效来自{' '}
        <Person who="team">@agent-ui 团队</Person>，欢迎来交流。
      </p>
    </Cell>
  );
}

export const Playground: Story = { render: () => <Person who="lin">@林小满</Person> };

/** Prototype card 14. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load. */
export const Open: Story = {
  render: () => (
    <div className="min-h-[260px] p-[8px]">
      <Person who="lin" defaultOpen>
        @林小满
      </Person>
    </div>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };
