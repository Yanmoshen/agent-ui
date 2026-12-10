import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Range, Seg, StageBox, Tile, Toggle } from '../../showcase/layout-kit';
import { Stack, type StackAlign } from './stack';

type Args = {
  direction: 'column' | 'row';
  align: StackAlign;
  gap: number;
  divider: boolean;
  animate: boolean;
};

const meta = {
  title: 'Components/Stack',
  args: { direction: 'column', align: 'start', gap: 12, divider: false, animate: true },
  argTypes: {
    direction: { control: 'inline-radio', options: ['column', 'row'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end', 'stretch'] },
    gap: { control: { type: 'range', min: 0, max: 32, step: 2 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const TILES = [
  { k: 'A', w: '62%', h: '46%', gold: true },
  { k: 'B', w: '84%', h: '72%' },
  { k: 'C', w: '48%', h: '38%' },
  { k: 'D', w: '70%', h: '58%' },
];

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const col = args.direction === 'column';
  const stretch = args.align === 'stretch';
  return (
    <Cell
      n="01"
      title="堆叠"
      en="Stack"
      hint="把一组东西按横排或竖排摆好，统一间距、对齐，可以自动插分隔线。改参数时每一块都滑到新位置。"
    >
      <StageBox className="h-[196px] overflow-hidden p-[14px]">
        <Stack
          direction={args.direction}
          align={args.align}
          gap={args.gap}
          divider={args.divider}
          animate={args.animate}
          className="h-full"
        >
          {TILES.map((t) => (
            <Tile
              key={t.k}
              gold={t.gold}
              className="flex-none"
              style={
                col
                  ? { width: stretch ? undefined : t.w, height: 30 }
                  : { width: 52, height: stretch ? undefined : t.h }
              }
            >
              {t.k}
            </Tile>
          ))}
        </Stack>
      </StageBox>
      <Controls>
        <Ctl label="方向">
          <Seg
            label="方向"
            value={args.direction}
            options={[
              ['column', '竖排'],
              ['row', '横排'],
            ]}
            onChange={(direction) => set({ direction })}
          />
        </Ctl>
        <Ctl label="对齐">
          <Seg
            label="对齐"
            value={args.align}
            options={[
              ['start', '起点'],
              ['center', '居中'],
              ['end', '终点'],
              ['stretch', '拉伸'],
            ]}
            onChange={(align) => set({ align })}
          />
        </Ctl>
        <Ctl label="间距" value={`${args.gap}px`}>
          <Range
            label="间距"
            value={args.gap}
            min={0}
            max={32}
            step={2}
            onChange={(gap) => set({ gap })}
          />
        </Ctl>
        <Ctl label="分隔线">
          <Toggle label="分隔线" checked={args.divider} onChange={(divider) => set({ divider })} />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>Stack</i> direction=<b>&quot;{args.direction}&quot;</b> gap={'{'}
        <b>{args.gap}</b>
        {'}'} align=<b>&quot;{args.align}&quot;</b>
        {args.divider ? (
          <>
            {' '}
            <b>divider</b>
          </>
        ) : null}{' '}
        /&gt;
      </Code>
    </Cell>
  );
}

/** The prototype card. The controls under the card and in the Controls panel are the same args. */
export const Playground: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

export const LightAndDark: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Themes>{() => <Demo args={args} set={update} />}</Themes>;
  },
};

/** A row with the built-in hairline divider between items. */
export const RowWithDividers: Story = {
  args: { direction: 'row', align: 'center', divider: true, gap: 16 },
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};
