import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Image } from './image';
import { GALLERY_ART } from './story-art';

const GALLERY_ITEMS = GALLERY_ART.map((a) => ({
  src: a.src,
  alt: a.title,
  title: a.title,
  caption: a.caption,
}));

const meta = {
  title: 'Data Display/Image',
  component: Image,
  args: {
    src: GALLERY_ART[0]!.src,
    alt: GALLERY_ART[0]!.title,
    aspectRatio: '16 / 9',
    objectFit: 'cover',
    radius: 8,
    lazy: true,
    hoverZoom: true,
    zoomScale: 1.06,
    preview: true,
    caption: GALLERY_ART[0]!.caption,
    captionPosition: 'below',
    bordered: true,
  },
  argTypes: {
    objectFit: { control: 'select', options: ['cover', 'contain', 'fill', 'none', 'scale-down'] },
    captionPosition: { control: 'inline-radio', options: ['below', 'overlay'] },
    radius: { control: { type: 'number', min: 0, max: 20 } },
    zoomScale: { control: { type: 'number', min: 1, max: 1.25, step: 0.02 } },
  },
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="max-w-[420px]">
          <Image {...args} preview={args.preview ? { gallery: GALLERY_ITEMS, index: 0 } : false} />
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GALLERY_ART.slice(0, 3).map((art, idx) => (
            <Image
              key={art.id}
              src={art.src}
              alt={art.title}
              aspectRatio="4 / 3"
              hoverZoom
              caption={art.title}
              captionPosition={idx === 1 ? 'overlay' : 'below'}
              preview={{ gallery: GALLERY_ITEMS, index: idx }}
            />
          ))}
          <Image
            src=""
            alt="无信号/加载失败回退态"
            aspectRatio="4 / 3"
            caption="优雅回退卡片（缺失或加载失败）"
          />
        </div>
      )}
    </Themes>
  ),
};
