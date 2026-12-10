/* Gallery cards for the Masonry story and the showcase (not part of the library). */
const H = [120, 78, 150, 96, 168, 88, 132, 110, 74, 144, 102, 126, 90, 160, 84, 138, 116, 98];
const T = [
  '晨光',
  '金箔',
  '山脊',
  '落日',
  '麦田',
  '琥珀',
  '沙丘',
  '铜镜',
  '蜂蜜',
  '秋叶',
  '烛光',
  '香槟',
  '黄铜',
  '稻穗',
  '琉金',
  '暖阳',
  '鎏金',
  '流沙',
];
const G = [
  ['#FFF3D6', '#E8BC55'],
  ['#F7E6BD', '#C99426'],
  ['#FBEFD0', '#D9A23A'],
  ['#F0DDB0', '#B9861E'],
  ['#FFF8E6', '#EDC765'],
  ['#EBD3A0', '#9A6B12'],
] as const;

/** A gallery card; the light sweep over the picture on hover is the `sheen` utility. */
export function GalleryCard({ n }: { n: number }) {
  const h = H[n % H.length]!;
  const g = G[n % G.length]!;
  return (
    <div className="overflow-hidden rounded-[9px] bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) shadow-(--aui-raised)">
      <div
        className="sheen"
        style={{
          height: h,
          background: `linear-gradient(${120 + ((n * 23) % 90)}deg, ${g[0]}, ${g[1]})`,
        }}
      />
      <div className="h-[46px] overflow-hidden px-[9px] pt-[7px] pb-[8px] text-[11.5px] leading-[1.35] font-semibold text-ellipsis whitespace-nowrap">
        {T[n % T.length]}
        <small className="block overflow-hidden text-[10.5px] font-medium text-ellipsis whitespace-nowrap text-fg-faint">
          {h * 6} × {h * 4} · {((n * 37) % 90) + 10} 赞
        </small>
      </div>
    </div>
  );
}
