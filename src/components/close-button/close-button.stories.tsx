import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { CloseButton } from './close-button';

const meta = {
  title: 'Components/CloseButton',
  component: CloseButton,
  args: { variant: 'default', shape: 'round', 'aria-label': '关闭' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'danger', 'on-image'] },
    shape: { control: 'inline-radio', options: ['round', 'square'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof CloseButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A warm photo stand-in, as in the prototype. */
const Photo = ({ children }: { children: React.ReactNode }) => (
  <div className="relative h-[84px] w-[132px] overflow-hidden rounded-[10px] bg-linear-135 from-[#3A2E1C] via-[#8A6424] via-55% to-[#E2B24C] before:absolute before:bottom-[-12px] before:left-[14px] before:h-[50px] before:w-[70px] before:rounded-t-full before:bg-black/25">
    {children}
  </div>
);

function Demo() {
  return (
    <Cell
      n="05"
      title="关闭按钮"
      en="CloseButton"
      hint="悬停时叉号转 90°；放在图片上会换成半透明深底。"
    >
      <Row>
        <CloseButton aria-label="关闭" />
        <CloseButton shape="square" aria-label="关闭" />
        <CloseButton variant="danger" aria-label="移除" />
        <Photo>
          <CloseButton
            variant="on-image"
            aria-label="移除图片"
            className="absolute top-[6px] right-[6px]"
          />
        </Photo>
      </Row>
    </Cell>
  );
}

/** Prototype card 05: round, square, danger and on-image. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Both sizes and shapes; the × is centred at each (no padding, grid centring). */
export const Sizes: Story = {
  render: () => (
    <Row>
      <CloseButton size="sm" />
      <CloseButton size="md" />
      <CloseButton size="sm" shape="square" />
      <CloseButton size="md" shape="square" />
      <CloseButton disabled />
    </Row>
  ),
};
