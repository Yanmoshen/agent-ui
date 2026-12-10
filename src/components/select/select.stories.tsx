import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Select, SelectGroup, SelectItem } from './select';

const meta = {
  title: 'Components/Select',
  component: Select,
  args: { placeholder: '请选择时区', 'aria-label': '时区' },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

const Lab = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <span id={id} className="mb-[6px] block text-[12px] font-[550] text-fg">
    {children}
  </span>
);
const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-[14px] mb-[6px] block text-[11px] text-fg-faint">{children}</span>
);

const Zones = () => (
  <>
    <SelectGroup label="亚洲">
      <SelectItem value="bj" textValue="beijing" description="UTC+8">
        北京时间
      </SelectItem>
      <SelectItem value="tk" textValue="dongjing" description="UTC+9">
        东京
      </SelectItem>
      <SelectItem value="sg" textValue="xinjiapo" description="UTC+8">
        新加坡
      </SelectItem>
    </SelectGroup>
    <SelectGroup label="欧洲">
      <SelectItem value="ld" textValue="lundun" description="UTC+0">
        伦敦
      </SelectItem>
      <SelectItem value="pr" textValue="bali" description="UTC+1">
        巴黎
      </SelectItem>
      <SelectItem value="mo" textValue="mosike" description="UTC+3" disabled>
        莫斯科
      </SelectItem>
    </SelectGroup>
    <SelectGroup label="美洲">
      <SelectItem value="ny" textValue="niuyue" description="UTC−5">
        纽约
      </SelectItem>
      <SelectItem value="la" textValue="luoshanji" description="UTC−8">
        洛杉矶
      </SelectItem>
    </SelectGroup>
  </>
);

function Demo() {
  return (
    <Cell
      n="03"
      title="下拉选择"
      en="Select"
      hint="展开的菜单从选择框里长出来；一块浅金底色跟着鼠标或方向键在选项间滑动；选中的那项画出对勾。可以按拼音首字母跳转。"
    >
      <Lab>时区</Lab>
      <Select aria-label="时区" placeholder="请选择时区">
        <Zones />
      </Select>
      <Sub>小尺寸 · 默认值</Sub>
      <Select aria-label="排序" size="sm" defaultValue="recent" className="w-[160px]">
        <SelectItem value="recent" textValue="zuijin">
          最近更新
        </SelectItem>
        <SelectItem value="created" textValue="zuizao">
          最早创建
        </SelectItem>
        <SelectItem value="name" textValue="mingcheng">
          名称 A–Z
        </SelectItem>
        <SelectItem value="size" textValue="wenjian">
          文件大小
        </SelectItem>
      </Select>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[320px]">
      <Select {...args}>
        <Zones />
      </Select>
    </div>
  ),
};

/** Prototype card 03. Type "b" or "l" with the list open to jump (pinyin textValue). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load, to see the sliding highlight and the drawn check. */
export const Open: Story = {
  render: () => (
    <div className="h-[340px] max-w-[320px]">
      <Select aria-label="时区" defaultValue="tk" defaultOpen>
        <Zones />
      </Select>
    </div>
  ),
};

export const Invalid: Story = {
  render: () => (
    <div className="max-w-[320px]">
      <Select aria-label="时区" placeholder="请选择时区" aria-invalid>
        <Zones />
      </Select>
    </div>
  ),
};
