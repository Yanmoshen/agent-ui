import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Row, Stage } from '../../showcase/story-kit';
import { ThemeToggle, type Theme } from './theme-toggle';

const meta = {
  title: 'Components/ThemeToggle',
  component: ThemeToggle,
  args: { variant: 'switch', label: '暗色主题', attribute: 'class' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['switch', 'icon'] },
    attribute: { control: 'inline-radio', options: ['data-theme', 'class'] },
  },
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Uncontrolled: flips the theme of the whole page. `attribute="class"` here so it toggles
 * the same `dark` class as the Storybook toolbar and stays in sync with it.
 */
export const Playground: Story = {};

/** Prototype card 19: switch and icon variants, both driving the page theme. */
export const Overview: Story = {
  render: () => (
    <Cell
      n="19"
      title="日月主题切换"
      en="ThemeToggle"
      hint="点一下整页切换：太阳收起变成月亮，星星亮起来。"
    >
      <Row>
        <ThemeToggle attribute="class" label="暗色主题" />
        <ThemeToggle attribute="class" variant="icon" label="暗色主题" />
      </Row>
    </Cell>
  ),
};

/** Controlled: wired to local state instead of the document; each stage keeps its own theme. */
export const Controlled: Story = {
  render: function Render() {
    const [a, setA] = useState<Theme>('light');
    const [b, setB] = useState<Theme>('dark');
    return (
      <div className="grid grid-cols-2 gap-[16px]">
        <Stage theme={a}>
          <Row>
            <ThemeToggle theme={a} onThemeChange={setA} label="暗色主题" />
            <ThemeToggle theme={a} onThemeChange={setA} variant="icon" label="暗色主题" />
          </Row>
        </Stage>
        <Stage theme={b}>
          <Row>
            <ThemeToggle theme={b} onThemeChange={setB} label="暗色主题" />
            <ThemeToggle theme={b} onThemeChange={setB} variant="icon" label="暗色主题" />
          </Row>
        </Stage>
      </div>
    );
  },
};
