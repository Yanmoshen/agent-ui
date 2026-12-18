import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, Crown, Sparkles, User } from 'lucide-react';
import { Themes } from '../../showcase/story-kit';
import { Avatar } from './avatar';

const SVG_PORTRAIT = (bg1: string, bg2: string, glyph: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><circle cx="40" cy="30" r="14" fill="rgba(255,250,240,0.85)"/><path d="M18 72c3-15 12-22 22-22s19 7 22 22" fill="rgba(255,250,240,0.85)"/><text x="40" y="34" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="${bg2}">${glyph}</text></svg>`,
  )}`;

const PORTRAIT_LIN = SVG_PORTRAIT('#d9a23a', '#6e4a0c', '林');
const PORTRAIT_ZHOU = SVG_PORTRAIT('#4e8c85', '#234c48', '周');
const PORTRAIT_SHEN = SVG_PORTRAIT('#a85858', '#5c2626', '沈');

const meta = {
  title: 'Data Display/Avatar',
  component: Avatar,
  args: {
    name: '林清和',
    size: 'lg',
    shape: 'circle',
    tone: 'kraft',
    ring: 'gold',
    loading: false,
  },
  argTypes: {
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
    shape: { control: 'inline-radio', options: ['circle', 'rounded'] },
    tone: { control: 'select', options: ['kraft', 'gold', 'ink', 'wine', 'sage'] },
    ring: { control: 'select', options: [false, 'gold', 'subtle'] },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="flex flex-wrap items-center gap-5 py-2">
          <Avatar {...args} src={PORTRAIT_LIN} />
          <Avatar {...args} />
          <Avatar
            {...args}
            badge={
              <span className="grid size-[18px] place-items-center rounded-full bg-foil text-on-gold shadow-elev-1">
                <Crown className="size-[11px]" />
              </span>
            }
          />
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-6">
          <div>
            <p className="m-0 mb-2.5 text-xs font-semibold text-fg-muted">
              团队成员头像 · 五种尺寸
            </p>
            <div className="flex flex-wrap items-end gap-4">
              <Avatar size="xs" name="陈默" tone="kraft" />
              <Avatar size="sm" name="周以安" src={PORTRAIT_ZHOU} />
              <Avatar size="md" name="林清和" src={PORTRAIT_LIN} ring="gold" />
              <Avatar size="lg" name="沈知微" src={PORTRAIT_SHEN} ring="gold" />
              <Avatar size="xl" name="顾南枝" tone="gold" ring="subtle" />
            </div>
          </div>

          <div>
            <p className="m-0 mb-2.5 text-xs font-semibold text-fg-muted">
              形状、烫金徽章与兜底状态
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar
                size="lg"
                shape="rounded"
                name="林清和"
                src={PORTRAIT_LIN}
                ring="gold"
                badge={
                  <span className="grid size-[18px] place-items-center rounded-full bg-foil text-on-gold shadow-elev-1">
                    <Check className="size-[11px]" strokeWidth={2.6} />
                  </span>
                }
              />
              <Avatar
                size="lg"
                name="陆星辰"
                tone="ink"
                ring="gold"
                badge={
                  <span className="grid size-[18px] place-items-center rounded-full bg-foil text-on-gold shadow-elev-1">
                    <Sparkles className="size-[10px]" />
                  </span>
                }
              />
              <Avatar size="lg" name="方明远" tone="sage" />
              <Avatar size="lg" name="许嘉宁" tone="wine" />
              <Avatar
                size="lg"
                src="https://invalid.example.test/broken.png"
                name="加载失败回退"
                initials="回退"
                tone="kraft"
              />
              <Avatar size="lg" fallback={<User />} tone="kraft" aria-label="匿名访客" />
              <Avatar size="lg" loading aria-label="加载中" />
            </div>
          </div>
        </div>
      )}
    </Themes>
  ),
};
