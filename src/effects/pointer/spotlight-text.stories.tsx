import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Example,
  ExampleThemes,
  FxThemes,
  PointerHint,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { SpotlightText, type SpotlightTextProps } from './spotlight-text';

type Args = SpotlightTextProps & StageArgs;

const meta = {
  title: 'Effects/Pointer/SpotlightText',
  component: SpotlightText,
  parameters: {
    docs: {
      description: {
        component:
          '鼠标光照反光字：金箔字上方像悬着一盏跟着鼠标走的灯——柔和的高光斑在字面上滑动，朝向灯的笔画边缘亮起一道细光，字的阴影朝背光方向轻轻偏移；鼠标离开后慢慢褪回普通金箔，空闲时可有一道微光缓慢漂移。只改 transform 和 opacity，离屏暂停；减弱动态与纯触屏设备显示静止的样子。',
      },
    },
  },
  args: {
    text: '流金岁月',
    fontSize: 88,
    fontWeight: 850,
    radius: 150,
    intensity: 1,
    softness: 0.6,
    smoothing: 0.45,
    rimWidth: 1.2,
    rimIntensity: 0.9,
    shadowDepth: 4,
    shadowBlur: 6,
    idleDrift: false,
    idleSpeed: 9,
    idleIntensity: 0.35,
  },
  argTypes: {
    ...stageArgTypes,
    radius: range(30, 400, 5),
    intensity: range(0, 1.5, 0.05),
    softness: range(0, 1, 0.05),
    smoothing: range(0, 1, 0.05),
    rimWidth: range(0, 4, 0.1),
    rimIntensity: range(0, 1, 0.05),
    shadowDepth: range(0, 16, 0.5),
    shadowBlur: range(0, 24, 0.5),
    idleSpeed: range(2, 30, 0.5),
    idleIntensity: range(0, 1, 0.05),
    highlight: color,
    rimColor: color,
    stops: { control: 'object' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <div>
      <PointerHint>
        把鼠标移到字上慢慢移动：高光跟着走，朝向光的笔画边缘会亮起；移开后慢慢褪去。
      </PointerHint>
      <FxThemes fontSize={fontSize} fontWeight={fontWeight} className="min-h-[240px]">
        {() => <SpotlightText {...args}>{text}</SpotlightText>}
      </FxThemes>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero title, a membership card and a price. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>鼠标移到每个例子上看光照。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="首屏大标题 · h1 · 空闲时一道微光缓慢漂移">
              <SpotlightText as="h1" idleDrift className="m-0 text-[60px] leading-[1.1] font-[850]">
                鎏金时刻
              </SpotlightText>
            </Example>
            <Example label="会员卡 · 小半径、强边光">
              <div className="rounded-[14px] bg-[#16130d] px-[22px] py-[18px] shadow-elev-2">
                <SpotlightText
                  className="text-[30px] font-[800] tracking-[0.08em]"
                  radius={90}
                  rimWidth={1}
                  stops={['#FBF0CF', '#EDC765', '#D9A23A', '#B9861E', '#8F6410']}
                >
                  BLACK GOLD
                </SpotlightText>
                <div className="mt-[6px] text-[11px] tracking-[0.2em] text-[#a89a7a]">
                  NO. 0008 · 黑金会员
                </div>
              </div>
            </Example>
            <Example label="价格">
              <SpotlightText className="text-[52px] leading-none font-[800] nums">
                ¥ 2,999
              </SpotlightText>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
