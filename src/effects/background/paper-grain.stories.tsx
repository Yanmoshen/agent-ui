import type { Meta, StoryObj } from '@storybook/react-vite';
import dunes from '../../showcase/assets/gilded-dunes.jpg';
import { Example, range } from '../../showcase/effects-kit';
import { AmbientStages, Hint } from '../../showcase/ambient-kit';
import { PaperGrain, type PaperGrainProps } from './paper-grain';

const meta = {
  title: 'Effects/Background/PaperGrain',
  component: PaperGrain,
  parameters: {
    docs: {
      description: {
        component:
          '颗粒纸感：盖在内容上（或垫在内容下）的一层细颗粒，像胶片颗粒，也像手工纸：细颗粒下面还有一层柔和的纸云与纤维斑驳，用黑白两种细点，所以亮色、暗色页面都看得见。可以加一些金箔纤维和碎屑，颜色跟着主题的金色走。纹理在页面上只画一次（canvas → 平铺图），从不逐帧生成；animated 打开后每秒跳几次（合成器上的阶梯动画），像胶片在放映。不会挡住点击；滚出屏幕和减弱动态时停住。',
      },
    },
  },
  args: {
    amount: 0.4,
    scale: 1,
    animated: false,
    fps: 8,
    blend: 'normal',
    flecks: 0.4,
    placement: 'over',
    seed: 7,
  },
  argTypes: {
    amount: range(0, 1, 0.05),
    scale: range(0.5, 4, 0.1),
    fps: range(1, 24, 1),
    blend: {
      control: 'select',
      options: ['normal', 'soft-light', 'overlay', 'multiply', 'screen'],
    },
    flecks: range(0, 1, 0.05),
    placement: { control: 'inline-radio', options: ['over', 'under'] },
    seed: range(1, 99, 1),
    as: { control: false },
  },
  render: (args) => (
    <div>
      <Hint>纸面上的细颗粒与金箔纤维；打开 animated 看胶片式的跳动，调 scale 让颗粒变粗。</Hint>
      <AmbientStages>
        {() => (
          <PaperGrain
            {...args}
            className="w-full max-w-[460px] rounded-[16px] bg-surface-tint px-[28px] py-[30px] shadow-elev-1"
          >
            <div className="text-[12px] tracking-[0.2em] text-ink">致 · 林清和</div>
            <p className="m-0 mt-[12px] text-[15px] leading-[2] text-fg">
              见字如面。秋天的银杏落了一地，我把最好看的一片夹在这封信里。等你回来，我们去山上的茶舍，看云从窗外慢慢走过。
            </p>
            <div className="mt-[14px] text-right text-[13px] text-fg-muted">周以安 · 十月</div>
          </PaperGrain>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<PaperGrainProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A certificate on gold-flecked paper, a photo with film grain, and a quiet page section. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="收藏证书 · 垫在内容下 · 金箔纤维多一些">
            <PaperGrain
              placement="under"
              amount={0.5}
              scale={1.6}
              flecks={0.8}
              className="w-full rounded-[14px] bg-surface-tint px-[24px] py-[22px] text-center shadow-elev-1"
            >
              <div className="text-[11px] tracking-[0.4em] text-ink">CERTIFICATE · 收藏证书</div>
              <div className="mt-[10px] text-[24px] font-[800]">鎏金岁月 · 年鉴</div>
              <div className="mt-[6px] text-[12.5px] text-fg-muted nums">编号 0427 / 0999</div>
            </PaperGrain>
          </Example>
          <Example label="照片 · 胶片颗粒在跳 · 12 fps · overlay">
            <PaperGrain
              animated
              fps={12}
              amount={0.55}
              blend="overlay"
              className="h-[180px] w-full overflow-hidden rounded-[14px]"
            >
              <img src={dunes} alt="金色沙丘" className="block h-full w-full object-cover" />
            </PaperGrain>
          </Example>
          <Example label="页面分区 · 很淡的纸感">
            <PaperGrain
              amount={0.22}
              className="w-full rounded-[14px] bg-surface px-[20px] py-[18px]"
            >
              <div className="text-[15px] font-[700]">关于我们</div>
              <p className="m-0 mt-[6px] text-[13px] leading-[1.8] text-fg-muted">
                我们在杭州的一间老仓库里做纸。每一张都从浸泡、抄纸到压印，经过十一道手工。
              </p>
            </PaperGrain>
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
