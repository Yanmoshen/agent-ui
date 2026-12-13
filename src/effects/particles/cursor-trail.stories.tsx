import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, SceneThemes, range } from '../../showcase/effects-kit';
import { CursorTrail } from './cursor-trail';

const meta = {
  title: 'Effects/Particles/CursorTrail',
  component: CursorTrail,
  parameters: {
    docs: {
      description: {
        component:
          '金粉光标拖尾：在区域里移动鼠标，身后拖着一条发光、越往后越细的金色丝带，移得快时冒出四角星闪光和翻转的碎金；停下就不再出。',
      },
    },
  },
  args: { density: 5, life: 9, size: 5, maxParticles: 400, disabled: false },
  argTypes: {
    density: range(1, 10, 1),
    life: range(3, 20, 1),
    size: range(2, 10, 1),
    maxParticles: range(50, 1000, 10),
  },
  render: (args) => (
    <SceneThemes>
      {() => (
        <CursorTrail {...args} className="fx-stage cursor-crosshair">
          <span className="pointer-events-none text-[13px] text-fg-faint">在这里移动鼠标</span>
        </CursorTrail>
      )}
    </SceneThemes>
  ),
} satisfies Meta<typeof CursorTrail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A signature pad, a hero area with a fine trail, and a drawing canvas with a long trail. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="签名区">
            <CursorTrail
              size={3}
              density={3}
              className="grid h-[110px] w-full max-w-[320px] cursor-crosshair place-items-center rounded-card bg-surface shadow-elev-1"
            >
              <span className="pointer-events-none text-[12px] text-fg-faint">在此签名</span>
            </CursorTrail>
          </Example>
          <Example label="首屏 · 细丝">
            <CursorTrail
              size={2}
              density={2}
              life={6}
              className="flex h-[110px] w-full flex-col justify-center rounded-card bg-surface-2 px-[20px]"
            >
              <span className="text-[22px] font-[800] text-ink">把想法写成金句</span>
              <span className="text-[12px] text-fg-muted">移动鼠标看看</span>
            </CursorTrail>
          </Example>
          <Example label="画板 · 长拖尾">
            <CursorTrail
              life={18}
              size={7}
              density={8}
              className="h-[110px] w-full max-w-[320px] cursor-crosshair rounded-card bg-[#151410]"
            />
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
