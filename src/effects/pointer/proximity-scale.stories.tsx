import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Example,
  ExampleThemes,
  FxThemes,
  PointerHint,
  color,
  falloffArgType,
  range,
  splitArgType,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { ProximityScale, type ProximityScaleProps } from './proximity-scale';

type Args = ProximityScaleProps & StageArgs;

const meta = {
  title: 'Effects/Pointer/ProximityScale',
  component: ProximityScale,
  parameters: {
    docs: {
      description: {
        component:
          '鼠标附近放大：像程序坞一样，鼠标附近的字平滑放大，最近的一个微微抬起、金色更亮，两边的字被轻轻推开不重叠。只用 transform，整行不会重排、盒子大小不变；鼠标离开后缓缓复原。减弱动态与纯触屏设备保持静止。',
      },
    },
  },
  args: {
    text: '把鼠标放在这一行字上',
    fontSize: 48,
    fontWeight: 750,
    radius: 110,
    maxScale: 1.7,
    lift: 0.14,
    falloff: 'smooth',
    smoothing: 0.3,
    spread: 0.85,
    brighten: 1,
    split: 'char',
  },
  argTypes: {
    ...stageArgTypes,
    radius: range(20, 400, 5),
    maxScale: range(1, 3, 0.05),
    lift: range(0, 0.6, 0.01),
    falloff: falloffArgType,
    smoothing: range(0, 1, 0.05),
    spread: range(0, 1, 0.05),
    brighten: range(0, 1, 0.05),
    split: splitArgType,
    color,
    highlightColor: color,
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <div>
      <PointerHint>
        把鼠标沿着这行字左右滑过：附近的字放大、最近的抬起变亮，邻字被推开。
      </PointerHint>
      <FxThemes fontSize={fontSize} fontWeight={fontWeight} className="min-h-[220px]">
        {() => <ProximityScale {...args}>{text}</ProximityScale>}
      </FxThemes>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const NAV = ['首页', '作品', '工坊', '典藏', '关于'];

/** A nav label row, a hero line and an English wordmark. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>鼠标滑过导航和标题。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="导航标签 · 按词放大">
              <nav className="flex gap-[22px] text-[17px] font-[650]">
                {NAV.map((n) => (
                  <a key={n} href="#" className="no-underline" onClick={(e) => e.preventDefault()}>
                    <ProximityScale split="word" radius={70} maxScale={1.35} lift={0.1}>
                      {n}
                    </ProximityScale>
                  </a>
                ))}
              </nav>
            </Example>
            <Example label="首屏标题 · h2">
              <ProximityScale as="h2" className="m-0 text-[40px] leading-[1.2] font-[800]">
                金色的字，跟着你走
              </ProximityScale>
            </Example>
            <Example label="英文字标 · 高斯衰减">
              <ProximityScale
                className="text-[34px] font-[800] tracking-[0.12em]"
                falloff="gaussian"
                maxScale={1.9}
                radius={90}
              >
                AURUM
              </ProximityScale>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
