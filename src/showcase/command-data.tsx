/* Story and showcase data for the CommandPalette (not part of the library). */
import {
  ChartIcon,
  ClockIcon,
  LinkIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  SparkleIcon,
  SunIcon,
} from '../components/icon/icon';
import {
  DrawerIcon,
  GridIcon,
  InfoIcon,
  LayersIcon,
  LayoutIcon,
  ListIcon,
  MessageIcon,
  MonitorIcon,
  PaletteIcon,
  SliderIcon,
} from './nav-icons';
import type {
  CommandGroup,
  CommandPage,
  CommandPaletteLabels,
} from '../components/command-palette/command-palette';

export const CMD_LABELS: Partial<CommandPaletteLabels> = {
  title: '命令面板',
  results: '搜索结果',
  placeholder: '搜索组件、操作…',
  empty: (q) => <>没有找到「{q}」</>,
  emptyHint: '试试拼音首字母，比如 jdt（进度条）',
  open: '打开',
  enter: '进入',
  select: '选择',
  back: '返回',
  close: '关闭',
};

export function commandGroups(): CommandGroup[] {
  return [
    {
      heading: '最近使用',
      items: [
        {
          id: 'progress',
          label: '进度条',
          description: 'Progress',
          keywords: ['jdt'],
          icon: <ChartIcon />,
        },
        {
          id: 'alert',
          label: '确认框',
          description: 'AlertDialog',
          keywords: ['qrk'],
          icon: <InfoIcon />,
        },
      ],
    },
    {
      heading: '组件',
      items: [
        {
          id: 'button',
          label: '按钮',
          description: 'Button',
          keywords: ['an'],
          icon: <GridIcon />,
        },
        {
          id: 'tabs',
          label: '标签页',
          description: 'Tabs',
          keywords: ['bqy'],
          icon: <LayoutIcon />,
        },
        {
          id: 'dropdown',
          label: '下拉菜单',
          description: 'DropdownMenu',
          keywords: ['xlcd'],
          icon: <ListIcon />,
        },
        {
          id: 'cmdk',
          label: '命令面板',
          description: 'CommandPalette',
          keywords: ['mlmb'],
          icon: <SearchIcon />,
        },
        {
          id: 'slider',
          label: '滑块',
          description: 'Slider',
          keywords: ['hk'],
          icon: <SliderIcon />,
        },
        {
          id: 'skeleton',
          label: '骨架屏',
          description: 'Skeleton',
          keywords: ['gjp'],
          icon: <LayersIcon />,
        },
        {
          id: 'ring',
          label: '环形进度',
          description: 'CircularProgress',
          keywords: ['hxjd'],
          icon: <ClockIcon />,
        },
        {
          id: 'drawer',
          label: '抽屉',
          description: 'Drawer',
          keywords: ['ct'],
          icon: <DrawerIcon />,
        },
        {
          id: 'tooltip',
          label: '悬停提示',
          description: 'Tooltip',
          keywords: ['xtts'],
          icon: <MessageIcon />,
        },
        {
          id: 'foil',
          label: '烫金流光字',
          description: 'FoilText',
          keywords: ['tjllz'],
          icon: <SparkleIcon />,
        },
      ],
    },
    {
      heading: '操作',
      items: [
        {
          id: 'theme',
          label: '切换主题…',
          keywords: ['qhzt'],
          icon: <PaletteIcon />,
          page: 'theme',
        },
        {
          id: 'new',
          label: '新建项目',
          keywords: ['xjxm'],
          icon: <PlusIcon />,
          shortcut: ['Ctrl', 'N'],
        },
        {
          id: 'link',
          label: '复制链接',
          keywords: ['fzlj'],
          icon: <LinkIcon />,
          shortcut: ['Ctrl', 'L'],
        },
        {
          id: 'settings',
          label: '打开设置',
          keywords: ['dksz'],
          icon: <SettingsIcon />,
          shortcut: ['Ctrl', ','],
        },
      ],
    },
  ];
}

export function commandPages(
  setTheme?: (t: 'light' | 'dark' | 'system') => void,
): Record<string, CommandPage> {
  return {
    theme: {
      title: '切换主题',
      placeholder: '选一个主题…',
      groups: [
        {
          heading: '切换主题',
          items: [
            {
              id: 'light',
              label: '亮色',
              keywords: ['ls'],
              icon: <SunIcon />,
              onSelect: () => setTheme?.('light'),
            },
            {
              id: 'dark',
              label: '暗色',
              keywords: ['as'],
              icon: <MoonIcon />,
              onSelect: () => setTheme?.('dark'),
            },
            {
              id: 'system',
              label: '跟随系统',
              keywords: ['gsxt'],
              icon: <MonitorIcon />,
              onSelect: () => setTheme?.('system'),
            },
          ],
        },
      ],
    },
  };
}
