import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Lab, Row, Themes } from '../../showcase/story-kit';
import {
  BellIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  FolderIcon,
  StarIcon,
  TrashIcon,
} from '../icon/icon';
import { IconTile } from './icon-tile';

const meta = {
  title: 'Components/IconTile',
  component: IconTile,
  args: { tone: 'foil', size: 'md', children: <StarIcon /> },
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['foil', 'soft', 'success', 'info', 'warning', 'danger'],
    },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    children: { control: false },
  },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo() {
  return (
    <Cell
      n="10"
      title="图标方块"
      en="IconTile"
      hint="带底色的图标块，常放在列表或功能卡片开头；悬停轻轻一歪。"
    >
      <Row>
        <IconTile tone="foil">
          <StarIcon />
        </IconTile>
        <IconTile tone="soft">
          <FolderIcon />
        </IconTile>
        <IconTile tone="success">
          <CheckIcon />
        </IconTile>
        <IconTile tone="info">
          <ChatIcon />
        </IconTile>
        <IconTile tone="warning">
          <BellIcon />
        </IconTile>
        <IconTile tone="danger">
          <TrashIcon />
        </IconTile>
      </Row>
      <Row>
        <Lab>三种尺寸</Lab>
        {(['sm', 'md', 'lg'] as const).map((s) => (
          <IconTile key={s} tone="soft" size={s}>
            <CalendarIcon />
          </IconTile>
        ))}
      </Row>
    </Cell>
  );
}

/** Prototype card 10: six tones and three sizes. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
