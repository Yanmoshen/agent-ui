import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { CheckIcon } from '../icon/icon';
import { Input } from '../input/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '../input-group/input-group';
import { MultiSelect } from '../multi-select/multi-select';
import { NumberInput } from '../number-input/number-input';
import { OTPInput } from '../otp-input/otp-input';
import { RadioGroup, RadioGroupItem } from '../radio-group/radio-group';
import { Select, SelectItem } from '../select/select';
import { Slider } from '../slider/slider';
import { TagInput } from '../tag-input/tag-input';
import { FormField, FormFieldCounter } from './form-field';

const meta = {
  title: 'Components/FormField',
  component: FormField,
  args: { label: '昵称', hint: '2 到 16 个字', required: true, children: null },
} satisfies Meta<typeof FormField>;

export default meta;
type Story = StoryObj<typeof meta>;

const isMail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

function SignupForm() {
  const [name, setName] = useState('');
  const [mail, setMail] = useState('');
  const [site, setSite] = useState('');
  const [agree, setAgree] = useState(false);
  // a field shows its error once it has been checked (blur or submit)
  const [checked, setChecked] = useState({ name: false, mail: false, agree: false });
  const [saved, setSaved] = useState(false);

  const len = [...name.trim()].length;
  const ok = { name: len >= 2 && len <= 16, mail: isMail(mail), agree };
  const show = (k: keyof typeof ok) => checked[k] && !ok[k];

  return (
    <form
      noValidate
      className="flex flex-col gap-[12px]"
      onSubmit={(e) => {
        e.preventDefault();
        setChecked({ name: true, mail: true, agree: true });
        if (ok.name && ok.mail && ok.agree) {
          setSaved(true);
          setTimeout(() => setSaved(false), 1800);
        } else {
          const first = !ok.name ? 'nm' : !ok.mail ? 'em' : 'ag';
          document.getElementById(first)?.focus();
        }
      }}
      onReset={() => {
        setName('');
        setMail('');
        setSite('');
        setAgree(false);
        setChecked({ name: false, mail: false, agree: false });
      }}
    >
      <FormField
        label="昵称"
        required
        controlId="nm"
        hint="2 到 16 个字"
        error={show('name') || [...name].length > 16 ? '昵称要 2 到 16 个字' : undefined}
        valid={ok.name}
        counter={<FormFieldCounter value={[...name].length} max={16} />}
      >
        <Input
          placeholder="怎么称呼你"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name && setChecked((c) => ({ ...c, name: true }))}
        />
      </FormField>
      <FormField
        label="邮箱"
        required
        controlId="em"
        hint="用来接收通知，不会公开"
        error={show('mail') ? '邮箱格式不对' : undefined}
        valid={ok.mail}
      >
        <Input
          placeholder="name@example.com"
          autoComplete="off"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
          onBlur={() => mail && setChecked((c) => ({ ...c, mail: true }))}
        />
      </FormField>
      <FormField label="个人网站" optional optionalLabel="选填" hint="会显示在你的主页上">
        <InputGroup>
          <InputGroupAddon>https://</InputGroupAddon>
          <InputGroupInput
            placeholder="example.com"
            value={site}
            onChange={(e) => setSite(e.target.value)}
          />
        </InputGroup>
      </FormField>
      <FormField error={show('agree') ? '需要先同意条款' : undefined}>
        <>
          <label className="flex cursor-pointer items-center gap-[8px] text-[13px] select-none">
            <Checkbox id="ag" checked={agree} onCheckedChange={(v) => setAgree(v === true)} />
            我已阅读并同意服务条款
          </label>
        </>
      </FormField>
      <div className="mt-[6px] flex items-center gap-[10px]">
        <Button type="submit">
          {saved ? <CheckIcon /> : null}
          {saved ? '已保存' : '保存'}
        </Button>
        <Button type="reset" variant="ghost">
          重置
        </Button>
      </div>
    </form>
  );
}

function Demo() {
  return (
    <Cell
      n="13"
      title="表单字段"
      en="FormField"
      hint="标签、必填金星、说明、字数统计、报错。说明和报错共用一行，切换时不跳；填对了框里画出一个对勾。直接点“保存”试试。"
    >
      <SignupForm />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[340px]">
      <FormField {...args}>
        <Input placeholder="怎么称呼你" />
      </FormField>
    </div>
  ),
};

/** Prototype card 13: validates on submit; errors swap in on the reserved line. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** The same message line with the other controls of this batch. */
export const AnyControl: Story = {
  render: () => (
    <div className="grid max-w-[720px] grid-cols-2 gap-x-[20px] gap-y-[4px]">
      <FormField label="模型" hint="影响速度和成本" required>
        <Select placeholder="请选择">
          <SelectItem value="fast">快速</SelectItem>
          <SelectItem value="balanced">均衡</SelectItem>
        </Select>
      </FormField>
      <FormField label="并发数" error="不能超过 8" required>
        <NumberInput defaultValue={12} min={1} max={20} />
      </FormField>
      <FormField label="负责人" hint="可以多选">
        <MultiSelect
          options={['王小明', '李华', '陈静'].map((l) => ({ value: l, label: l }))}
          placeholder="选择负责人"
        />
      </FormField>
      <FormField label="关键词" error="至少加一个关键词">
        <TagInput placeholder="输入后回车" />
      </FormField>
      <FormField label="温度" hint="越高越发散">
        <Slider defaultValue={[0.7]} min={0} max={1} step={0.1} />
      </FormField>
      <FormField label="通知" hint="选一种">
        <RadioGroup defaultValue="hour" orientation="horizontal">
          <RadioGroupItem value="each">每条</RadioGroupItem>
          <RadioGroupItem value="hour">每小时</RadioGroupItem>
        </RadioGroup>
      </FormField>
      <FormField label="验证码" error="验证码不对">
        <OTPInput length={6} groupSize={3} />
      </FormField>
      <FormField label="邮箱" valid hint="已验证">
        <Input defaultValue="me@example.com" />
      </FormField>
    </div>
  ),
};
