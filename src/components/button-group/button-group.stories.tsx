import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Lab, Row, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  HistoryIcon,
  RedoIcon,
  UndoIcon,
} from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { ButtonGroup } from './button-group';

const meta = {
  title: 'Components/ButtonGroup',
  component: ButtonGroup,
  args: { variant: 'surface', orientation: 'horizontal' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['surface', 'soft'] },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
  },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Single choice wired with aria-pressed: the group only draws it. */
function Align() {
  const [v, setV] = useState('left');
  const items = [
    { key: 'left', label: '左对齐', icon: <AlignLeftIcon /> },
    { key: 'center', label: '居中', icon: <AlignCenterIcon /> },
    { key: 'right', label: '右对齐', icon: <AlignRightIcon /> },
  ];
  return (
    <ButtonGroup aria-label="对齐">
      {items.map((it) => (
        <IconButton
          key={it.key}
          aria-label={it.label}
          aria-pressed={v === it.key}
          onClick={() => setV(it.key)}
        >
          {it.icon}
        </IconButton>
      ))}
    </ButtonGroup>
  );
}

function Range() {
  const [v, setV] = useState('日');
  return (
    <ButtonGroup orientation="vertical" aria-label="时间范围">
      {['日', '周', '月'].map((k) => (
        <Button key={k} aria-pressed={v === k} onClick={() => setV(k)}>
          {k}
        </Button>
      ))}
    </ButtonGroup>
  );
}

function Demo() {
  return (
    <Cell
      n="02"
      title="按钮组"
      en="ButtonGroup"
      hint="几个按钮连成一组，中间只有发丝缝，没有边框；可以单选。"
    >
      <Row>
        <Align />
        <ButtonGroup variant="soft" aria-label="编辑历史">
          <Button>
            <UndoIcon />
            撤销
          </Button>
          <Button>
            <RedoIcon />
            重做
          </Button>
          <IconButton aria-label="历史">
            <HistoryIcon />
          </IconButton>
        </ButtonGroup>
      </Row>
      <Row>
        <Lab>竖排</Lab>
        <Range />
      </Row>
    </Cell>
  );
}

/** Prototype card 02: surface group with single choice, soft group, vertical group. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** `data-state="on"` (e.g. from a Radix Toggle) draws the same selected line as aria-pressed. */
export const DataStateOn: Story = {
  render: (args) => (
    <ButtonGroup {...args}>
      <Button data-state="on">粗体</Button>
      <Button>斜体</Button>
      <Button>下划线</Button>
    </ButtonGroup>
  ),
};
