import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { GALLERY_ART } from '../image/story-art';
import { Lightbox, type LightboxItem } from './lightbox';

const LIGHTBOX_ITEMS: readonly LightboxItem[] = GALLERY_ART.map((a) => ({
  src: a.src,
  alt: a.title,
  title: a.title,
  caption: a.caption,
}));

const meta = {
  title: 'Data Display/Lightbox',
  component: Lightbox,
  args: {
    open: false,
    onOpenChange: () => {},
    items: LIGHTBOX_ITEMS,
    minZoom: 0.5,
    maxZoom: 4,
    zoomStep: 0.35,
    loop: true,
    showThumbnails: true,
    showCounter: true,
    closeOnBackdrop: true,
  },
  argTypes: {
    items: { table: { disable: true } },
    open: { table: { disable: true } },
    onOpenChange: { table: { disable: true } },
    minZoom: { control: { type: 'number', min: 0.25, max: 1, step: 0.05 } },
    maxZoom: { control: { type: 'number', min: 2, max: 6, step: 0.5 } },
  },
} satisfies Meta<typeof Lightbox>;

export default meta;
type Story = StoryObj<typeof meta>;

function LightboxDemo(args: React.ComponentProps<typeof Lightbox>) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LIGHTBOX_ITEMS.map((item, idx) => (
          <button
            key={item.alt}
            type="button"
            className="group relative overflow-hidden rounded-control border-0 bg-surface p-0 text-left shadow-elev-1 focus-ring transition-shadow hover:shadow-elev-2"
            onClick={() => {
              setIndex(idx);
              setOpen(true);
            }}
          >
            <img
              src={item.src}
              alt={item.alt}
              className="block aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="px-2.5 py-2 text-xs font-medium text-fg">{item.title}</div>
          </button>
        ))}
      </div>
      <div>
        <Button size="sm" variant="solid" onClick={() => setOpen(true)}>
          打开全屏灯箱（支持滚轮缩放 / 拖拽平移 / 旋转 / 键盘快捷键）
        </Button>
      </div>
      <Lightbox
        {...args}
        open={open}
        onOpenChange={setOpen}
        items={LIGHTBOX_ITEMS}
        index={index}
        onIndexChange={setIndex}
      />
    </div>
  );
}

export const Playground: Story = {
  render: (args) => <Themes>{() => <LightboxDemo {...args} />}</Themes>,
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <LightboxDemo
          open={false}
          onOpenChange={() => {}}
          items={LIGHTBOX_ITEMS}
          showThumbnails
          showCounter
          loop
        />
      )}
    </Themes>
  ),
};
