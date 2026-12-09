import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { DownloadIcon, LinkIcon, MailIcon, QrCodeIcon } from '../icon/icon';
import { ShareButton, type ShareTarget } from './share-button';

const targets: ShareTarget[] = [
  { label: '复制链接', icon: <LinkIcon /> },
  { label: '二维码', icon: <QrCodeIcon /> },
  { label: '邮件', icon: <MailIcon /> },
  { label: '存为图片', icon: <DownloadIcon /> },
];

const meta = {
  title: 'Components/ShareButton',
  component: ShareButton,
  args: { targets, label: '分享' },
  argTypes: { targets: { control: false } },
} satisfies Meta<typeof ShareButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo({ open }: { open?: boolean }) {
  return (
    <Cell n="07" title="分享按钮" en="ShareButton" hint="点开后，分享去向一个接一个弹出来。">
      <Row className="pb-[84px]">
        <ShareButton targets={targets} label="分享" defaultOpen={open} />
      </Row>
    </Cell>
  );
}

/** Prototype card 07. Click: the panel drops in and the targets pop in one after another. */
export const Overview: Story = { render: () => <Demo /> };

export const Open: Story = { render: () => <Demo open /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
