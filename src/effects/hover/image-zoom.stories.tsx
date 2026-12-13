import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, cardClass, dunes } from '../../showcase/hover-kit';
import { HoverLift } from './hover-lift';
import { ImageZoom, type ImageZoomProps } from './image-zoom';

const meta = {
  title: 'Effects/Hover/ImageZoom',
  component: ImageZoom,
  parameters: {
    docs: {
      description: {
        component:
          '图片放大：图片在框内缓慢放大，同时被一层暖光轻轻提亮，静止时四角那圈柔和的暗角渐渐褪去。origin 选 pointer 时朝鼠标进入的位置放大（只在进入时取一次点）。',
      },
    },
  },
  args: { scale: 1.08, duration: 900, origin: 'center', brighten: 0.5, vignette: 0.6 },
  argTypes: {
    scale: range(1, 1.4, 0.01),
    duration: range(200, 2400, 10),
    origin: { control: 'inline-radio', options: ['center', 'pointer'] },
    brighten: range(0, 1, 0.05),
    vignette: range(0, 1, 0.05),
    src: { control: false },
    alt: { control: false },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：图片缓慢放大、变亮，暗角褪去；移开后慢慢还原。</PointerHint>
      <HoverStages>
        {() => (
          <ImageZoom
            {...args}
            src={dunes}
            alt="金色沙丘"
            className="h-[200px] w-[300px] rounded-[14px]"
          />
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<ImageZoomProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A product card (with lift) and a gallery strip zooming toward the pointer. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到图片上；下面一排从不同方向进入试试。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="商品卡片 · 配合卡片上浮">
              <HoverLift asChild lift={4}>
                <a href="#p" className={cardClass} onClick={(e) => e.preventDefault()}>
                  <ImageZoom
                    src={dunes}
                    alt="沙丘摄影集"
                    scale={1.1}
                    className="h-[140px] rounded-[10px]"
                  />
                  <CardText title="《流金沙海》摄影集" meta="精装 · 签名版" price="¥ 398" />
                </a>
              </HoverLift>
            </Example>
            <Example label="图集 · 朝鼠标进入的位置放大">
              <div className="flex gap-[8px]">
                {(['gold', 'jade', 'rose'] as const).map((t, i) => (
                  <ImageZoom
                    key={t}
                    origin="pointer"
                    scale={1.18}
                    className="h-[96px] w-[96px] rounded-[10px]"
                    role="img"
                    aria-label={`作品 ${i + 1}`}
                  >
                    <Art tone={t} glyph={['金', '翠', '霞'][i]!} />
                  </ImageZoom>
                ))}
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
