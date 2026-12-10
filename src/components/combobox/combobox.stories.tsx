import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import type { ListFilter, ListOption } from '../listbox/listbox';
import { Combobox } from './combobox';

/* Pinyin lives in the story, not in the library: the filter below is passed in. */
const CITIES: Array<[string, string[]]> = [
  ['上海', ['shang', 'hai']],
  ['深圳', ['shen', 'zhen']],
  ['沈阳', ['shen', 'yang']],
  ['石家庄', ['shi', 'jia', 'zhuang']],
  ['北京', ['bei', 'jing']],
  ['杭州', ['hang', 'zhou']],
  ['广州', ['guang', 'zhou']],
  ['成都', ['cheng', 'du']],
  ['南京', ['nan', 'jing']],
  ['苏州', ['su', 'zhou']],
  ['上饶', ['shang', 'rao']],
  ['西安', ['xi', 'an']],
];
const PINYIN = new Map(CITIES.map(([label, py]) => [label, py]));
const options: ListOption[] = CITIES.map(([label, py]) => ({
  value: label,
  label,
  description: py.join(''),
}));

/**
 * How many characters the query covers, reading each syllable as a whole ("shang") or
 * by its initial ("s"): "sh" → 上海's first char, "shh" → both, "shanghai" → both.
 */
function coveredChars(syllables: string[], query: string): number {
  let q = query.toLowerCase();
  let n = 0;
  for (const s of syllables) {
    if (!q) break;
    if (q.startsWith(s)) {
      q = q.slice(s.length);
      n++;
    } else if (s.startsWith(q)) {
      return n + 1;
    } else if (q[0] === s[0]) {
      q = q.slice(1);
      n++;
    } else return 0;
  }
  return q ? 0 : n;
}

const pinyinFilter: ListFilter = (option, query) => {
  const q = query.trim();
  if (!q) return true;
  const at = option.label.indexOf(q);
  if (at >= 0) return { ranges: [[at, at + q.length]] };
  const n = coveredChars(PINYIN.get(option.label) ?? [], q.replace(/\s+/g, ''));
  return n ? { ranges: [[0, n]] } : false;
};

const PinIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}>
    <circle cx="12" cy="10" r="3" />
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
  </svg>
);

const meta = {
  title: 'Components/Combobox',
  component: Combobox,
  args: { options, placeholder: '搜索城市', 'aria-label': '城市', emptyText: '没有找到相关结果' },
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [city, setCity] = useState('');
  return (
    <Cell
      n="04"
      title="可搜索下拉"
      en="Combobox"
      hint="边打字边筛选，命中的字变成金色粗体；找不到时显示空状态。试试输入“上”、“sh”或“sz”。"
    >
      <span className="mb-[6px] block text-[12px] font-[550]">城市</span>
      <Combobox
        aria-label="城市"
        options={options}
        filter={pinyinFilter}
        value={city}
        onValueChange={setCity}
        placeholder="搜索城市"
        emptyText="没有找到相关结果"
        icon={<PinIcon />}
      />
    </Cell>
  );
}

/** The default filter: case-insensitive "includes" on the label. */
export const Playground: Story = {
  render: (args) => (
    <div className="h-[320px] max-w-[320px]">
      <Combobox {...args} />
    </div>
  ),
};

/** Prototype card 04, with pinyin and pinyin-initial matching from a filter passed in by the story. */
export const Overview: Story = {
  render: () => (
    <div className="h-[360px]">
      <Demo />
    </div>
  ),
};

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const PinyinInitials: Story = {
  render: () => (
    <div className="h-[320px] max-w-[320px]">
      <Combobox
        aria-label="城市"
        options={options}
        filter={pinyinFilter}
        defaultValue="杭州"
        emptyText="没有找到相关结果"
        icon={<PinIcon />}
      />
    </div>
  ),
};
