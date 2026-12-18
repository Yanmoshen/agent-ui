import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { GALLERY_ART } from '../image/story-art';
import { Carousel } from './carousel';

const meta = {
  title: 'Data Display/Carousel',
  component: Carousel,
  args: {
    effect: 'slide',
    autoplay: true,
    interval: 1500,
    pauseOnHover: true,
    pauseOnFocus: true,
    loop: true,
    draggable: true,
    showArrows: true,
    showIndicators: true,
    aspectRatio: '16 / 9',
    radius: 8,
    transitionDuration: 420,
  },
  argTypes: {
    effect: { control: 'inline-radio', options: ['slide', 'fade'] },
    interval: { control: { type: 'number', min: 1000, max: 8000, step: 250 } },
    radius: { control: { type: 'number', min: 0, max: 18 } },
    transitionDuration: { control: { type: 'number', min: 150, max: 900 } },
  },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

function renderSlide(item: (typeof GALLERY_ART)[number]) {
  return (
    <div className="relative h-full w-full select-none">
      <img
        src={item.src}
        alt={item.title}
        draggable={false}
        className="block h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-5 pt-10 pb-11 text-[#fff8e7]">
        <div className="text-[11px] font-semibold tracking-[0.16em] text-[#f3d58a]">
          {item.subtitle}
        </div>
        <div className="mt-0.5 text-base font-semibold">{item.title}</div>
        <p className="m-0 mt-1 text-xs text-white/80">{item.caption}</p>
      </div>
    </div>
  );
}

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="mx-auto max-w-[680px]">
          <Carousel {...args} label="精选画廊轮播" items={GALLERY_ART.map(renderSlide)} />
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-fg-muted">淡入淡出模式（Fade）</div>
            <Carousel
              effect="fade"
              autoplay={false}
              aspectRatio="16 / 9"
              items={GALLERY_ART.map(renderSlide)}
            />
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold text-fg-muted">
              非循环模式（边界禁用箭头）
            </div>
            <Carousel
              effect="slide"
              loop={false}
              autoplay={false}
              aspectRatio="16 / 9"
              items={GALLERY_ART.slice(0, 3).map(renderSlide)}
            />
          </div>
        </div>
      )}
    </Themes>
  ),
};
