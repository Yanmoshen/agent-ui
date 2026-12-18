import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/react-vite';
import './preview.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    backgrounds: { disable: true },
    options: {
      storySort: {
        order: [
          'Showcase',
          'Foundations',
          'Components',
          'Effects',
          ['Overview', 'Text', 'Entrance', ['Overview']],
          'Charts',
          [
            'Overview',
            'LineChart',
            'AreaChart',
            'StackedAreaChart',
            'BarChart',
            'StackedBarChart',
            'HorizontalBarChart',
            'ComboChart',
            'Sparkline',
            'SparkBar',
          ],
          'Data Display',
          [
            'Overview',
            'Avatar',
            'AvatarGroup',
            'List',
            'VirtualList',
            'Descriptions',
            'Statistic',
            'Timeline',
            'Accordion',
            'Collapsible',
            'Countdown',
          ],
        ],
      },
    },
  },
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light',
      parentSelector: 'html',
    }),
  ],
  tags: ['autodocs'],
};

export default preview;
