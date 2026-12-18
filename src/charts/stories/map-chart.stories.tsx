import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import {
  CHINA_HUB_MARKERS,
  CHINA_HUB_ROUTES,
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  chinaProvinceSales,
  nextSeed,
  range,
  worldRevenue,
} from '../../showcase/chart-kit';
import { MapChart, type MapChartProps, type MapRegionInfo } from '../map';
import { chinaMap } from '../map/china';
import { worldMap } from '../map/world';

const initialChina = chinaProvinceSales(1);
const initialWorld = worldRevenue(1);
const CHINA_FMT = { suffix: ' 万' } as const;
const WORLD_FMT = { prefix: '$', suffix: ' 万' } as const;
const HUB_FMT = { suffix: ' 万件' } as const;
const WORLD_DOMAIN = [0, 5500] as const;
const HUB_DOMAIN = [0, 2400] as const;
const HUB_RADIUS = [4.5, 11] as const;
const HUB_ROUTE_WIDTH = [1.3, 3] as const;

const meta = {
  title: 'Charts/MapChart',
  component: MapChart,
  parameters: {
    docs: {
      description: {
        component:
          '地图图表（独立子入口 `agent-ui/charts/map`，中国数据 `agent-ui/charts/map/china`，世界数据 `agent-ui/charts/map/world`，零运行时网络请求）：基于 `d3-geo` 与紧凑量化 TopoJSON，支持中国 34 个省级行政区（含南海诸岛附图）与世界 177 国（内置中文国名映射）及任意自定义 GeoJSON/TopoJSON。提供连续烫金色阶填色与平滑更新过渡、散点/气泡标记（可选离屏自动暂停的脉冲环）、弧线连线入场绘制、滚轮缩放与拖拽平移、点击选区及牛皮纸悬浮提示框。',
      },
    },
  },
  args: {
    map: chinaMap,
    data: initialChina,
    title: '全国各省年度销售额',
    description: '万元 · 34 个省级行政区',
    valueName: '销售额',
    domain: [0, 2200],
    projection: 'auto',
    padding: 14,
    borderWidth: 0.75,
    hoverBorderWidth: 1.6,
    selectedBorderWidth: 2,
    showInset: true,
    showLabels: false,
    labelFontSize: 10,
    zoomable: true,
    minZoom: 1,
    maxZoom: 6,
    zoomStep: 1.35,
    showZoomControls: true,
    legendWidth: 140,
    height: 390,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    map: { control: false },
    data: { control: false },
    markers: { control: false },
    routes: { control: false },
    domain: { control: false },
    colors: { control: false },
    exclude: { control: false },
    onRegionClick: { control: false },
    onMarkerClick: { control: false },
    projection: {
      control: 'select',
      options: ['auto', 'conicChina', 'naturalEarth1', 'mercator', 'equalEarth'],
    },
    padding: range(0, 48, 2),
    borderWidth: range(0.3, 2.5, 0.1),
    hoverBorderWidth: range(0.8, 4, 0.2),
    selectedBorderWidth: range(1, 4.5, 0.2),
    labelFontSize: range(8, 15, 0.5),
    minZoom: range(0.6, 2, 0.2),
    maxZoom: range(2, 10, 0.5),
    zoomStep: range(1.1, 2, 0.05),
    legendWidth: range(80, 240, 10),
    enterMs: range(0, 2000, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initialChina}
      next={() => chinaProvinceSales(nextSeed())}
      hint="悬停查看省份数据并联动下方色阶标尺；滚轮缩放、拖拽平移，点击省份可选中或取消选中。"
    >
      {(rows, playKey) => (
        <MapChart {...args} data={rows} valueFormat={CHINA_FMT} playKey={playKey} />
      )}
    </ChartPlayground>
  ),
} satisfies Meta<MapChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 中国省级填色地图（亮色 & 暗色舞台，支持控件调参、重播与随机更新数据）。 */
export const Playground: Story = {};

/** 世界国家级填色地图（内置中文国名与 ISO 二/三位码自动匹配）。 */
export const World: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={initialWorld}
      next={() => worldRevenue(nextSeed())}
      hint="独立子入口 agent-ui/charts/map/world：内置 177 国中文国名与 ISO 码映射，支持滚轮缩放与拖拽浏览。"
    >
      {(rows, playKey) => (
        <MapChart
          title="全球区域业务营收分布"
          description="万美元 · Natural Earth 投影"
          map={worldMap}
          data={rows}
          valueName="年度营收"
          valueFormat={WORLD_FMT}
          domain={WORLD_DOMAIN}
          height={380}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};

/** 中国枢纽城市散点标记与金色弧线航线/物流网络（含脉冲光环与路径绘制入场动画）。 */
export const MarkersAndRoutes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={initialChina}
      next={() => chinaProvinceSales(nextSeed())}
      hint="叠加 9 大枢纽城市气泡标记与 11 条核心干线弧线；脉冲环仅使用合成层动画，滚出视口与减少动态下自动暂停。"
    >
      {(rows, playKey) => (
        <MapChart
          title="全国核心物流枢纽与干线网络"
          description="气泡大小表示枢纽吞吐量 · 弧线表示干线运力"
          map={chinaMap}
          data={rows}
          valueName="区域吞吐"
          valueFormat={HUB_FMT}
          domain={HUB_DOMAIN}
          markers={CHINA_HUB_MARKERS}
          routes={CHINA_HUB_ROUTES}
          markerPulse
          markerRadius={HUB_RADIUS}
          routeWidth={HUB_ROUTE_WIDTH}
          height={410}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};

function InteractiveSelectionCard() {
  const [selected, setSelected] = React.useState<MapRegionInfo | null>({
    id: '440000',
    name: '广东省',
    shortName: '广东',
    adcode: '440000',
    value: 1860,
  });

  return (
    <div className="flex flex-col gap-[10px]">
      <MapChart
        title="省级销售额 · 点击选区交互"
        description={
          selected
            ? `当前选中：${selected.name}（${Number.isFinite(selected.value) ? `${selected.value} 万元` : '暂无数据'}）`
            : '点击任意省份查看详情'
        }
        map={chinaMap}
        data={initialChina}
        valueName="销售额"
        valueFormat={{ suffix: ' 万元' }}
        domain={[0, 2000]}
        selectedRegion={selected?.id ?? null}
        onRegionClick={(info) => setSelected(info)}
        showLabels
        height={350}
      />
    </div>
  );
}

/** 业务示例：省级选区联动交互与部分覆盖地区（无数据留白）对比。 */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <InteractiveSelectionCard />
          <MapChart
            title="重点华东 / 华南 / 华北门店覆盖"
            description="仅标注已开城省份 · 未覆盖区域以暖羊皮纸灰留白"
            map={chinaMap}
            data={[
              { name: '上海', value: 168 },
              { name: '江苏', value: 142 },
              { name: '浙江', value: 136 },
              { name: '广东', value: 158 },
              { name: '北京', value: 124 },
              { name: '福建', value: 86 },
              { name: '山东', value: 78 },
              { name: '四川', value: 92 },
              { name: '湖北', value: 64 },
              { name: '重庆', value: 58 },
            ]}
            valueName="门店数"
            valueFormat={{ suffix: ' 家' }}
            noDataText="暂未入驻"
            domain={[0, 180]}
            height={350}
          />
        </>
      )}
    </ChartExamples>
  ),
};
