/**
 * Offline luxury editorial SVG artwork data URIs for Storybook demos (zero network requests).
 */

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export interface GalleryArtItem {
  id: string;
  title: string;
  subtitle: string;
  caption: string;
  src: string;
}

export const GALLERY_ART: readonly GalleryArtItem[] = [
  {
    id: 'aurum-desk',
    title: '鎏金案头器皿 · 春季典藏',
    subtitle: 'AURUM COLLECTION 2026',
    caption: '黄铜拉丝工艺与暖色胡桃木底座组合，适用于静谧办公与陈列空间。',
    src: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
        <defs>
          <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#221c14"/>
            <stop offset="55%" stop-color="#3a2e1d"/>
            <stop offset="100%" stop-color="#18140f"/>
          </linearGradient>
          <linearGradient id="gold1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f9e3a3"/>
            <stop offset="45%" stop-color="#e2b24c"/>
            <stop offset="100%" stop-color="#9e6d12"/>
          </linearGradient>
          <radialGradient id="glow1" cx="50%" cy="46%" r="42%">
            <stop offset="0%" stop-color="#e8bc55" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#e8bc55" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#bg1)"/>
        <rect width="960" height="540" fill="url(#glow1)"/>
        <circle cx="480" cy="255" r="142" fill="none" stroke="url(#gold1)" stroke-width="2" opacity="0.65"/>
        <circle cx="480" cy="255" r="102" fill="url(#gold1)" opacity="0.16"/>
        <rect x="370" y="210" width="220" height="128" rx="16" fill="url(#gold1)" opacity="0.92"/>
        <rect x="394" y="232" width="172" height="84" rx="10" fill="#231d15"/>
        <path d="M430 274h100M455 256h50" stroke="url(#gold1)" stroke-width="3" stroke-linecap="round"/>
        <text x="480" y="438" text-anchor="middle" fill="#f3d58a" font-size="22" font-family="sans-serif" letter-spacing="6">AURUM · 鎏金典藏</text>
      </svg>
    `),
  },
  {
    id: 'kraft-notebook',
    title: '手制牛皮纸精装手账',
    subtitle: 'TACTILE PAPER SERIES',
    caption: '300g 进口暖米色艺术纸封面配压凹烫金徽章，180° 平摊装帧。',
    src: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
        <defs>
          <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f3ead8"/>
            <stop offset="55%" stop-color="#e5d5b7"/>
            <stop offset="100%" stop-color="#d4be96"/>
          </linearGradient>
          <linearGradient id="foil2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c99426"/>
            <stop offset="50%" stop-color="#f3d58a"/>
            <stop offset="100%" stop-color="#85570a"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#bg2)"/>
        <rect x="315" y="96" width="330" height="348" rx="14" fill="#2a241b" opacity="0.14" transform="translate(14,16)"/>
        <rect x="315" y="96" width="330" height="348" rx="14" fill="#fcf8ee" stroke="#c99426" stroke-width="1.5" stroke-opacity="0.4"/>
        <rect x="315" y="96" width="38" height="348" rx="10" fill="url(#foil2)" opacity="0.88"/>
        <circle cx="495" cy="242" r="46" fill="none" stroke="url(#foil2)" stroke-width="2.5"/>
        <path d="M495 210l12 24 26 4-19 18 4 26-23-12-23 12 4-26-19-18 26-4z" fill="url(#foil2)"/>
        <text x="495" y="346" text-anchor="middle" fill="#6b4e16" font-size="19" font-family="sans-serif" letter-spacing="4">暖牛皮纸 · 手工压凹</text>
      </svg>
    `),
  },
  {
    id: 'sage-tea',
    title: '青瓷金缮茶具礼盒',
    subtitle: 'INK GREEN & GOLD',
    caption: '哑光墨绿釉面配手工金缮修纹，在光影流转间呈现克制东方韵味。',
    src: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
        <defs>
          <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#172624"/>
            <stop offset="60%" stop-color="#243c39"/>
            <stop offset="100%" stop-color="#111d1b"/>
          </linearGradient>
          <linearGradient id="gold3" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f9e3a3"/>
            <stop offset="50%" stop-color="#d9a23a"/>
            <stop offset="100%" stop-color="#9e6d12"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#bg3)"/>
        <ellipse cx="480" cy="368" rx="180" ry="26" fill="#0b1312" opacity="0.55"/>
        <path d="M350 220h260c-12 96-54 140-130 140s-118-44-130-140z" fill="#2f5651" stroke="url(#gold3)" stroke-width="2.5"/>
        <path d="M430 222l22 52-14 44 26 38" fill="none" stroke="url(#gold3)" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="480" cy="220" rx="130" ry="20" fill="#3b6b64" stroke="url(#gold3)" stroke-width="2"/>
        <text x="480" y="446" text-anchor="middle" fill="#e9cf89" font-size="21" font-family="sans-serif" letter-spacing="5">青瓷金缮 · 东方器物</text>
      </svg>
    `),
  },
  {
    id: 'wine-seal',
    title: '勃艮第火漆礼封套装',
    subtitle: 'BURGUNDY WAX & FOIL',
    caption: '深酒红天然蜂蜡与黄铜浮雕印章，适合重要邀约与典藏证书缄封。',
    src: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
        <defs>
          <linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2c1718"/>
            <stop offset="55%" stop-color="#4b2224"/>
            <stop offset="100%" stop-color="#1e1011"/>
          </linearGradient>
          <linearGradient id="gold4" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f9e3a3"/>
            <stop offset="50%" stop-color="#e2b24c"/>
            <stop offset="100%" stop-color="#a87517"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#bg4)"/>
        <rect x="240" y="130" width="480" height="280" rx="14" fill="#f7f0e2" opacity="0.94"/>
        <path d="M240 144l240 156 240-156" fill="none" stroke="#c99426" stroke-width="2" opacity="0.65"/>
        <circle cx="480" cy="285" r="46" fill="#8c3b3b" stroke="url(#gold4)" stroke-width="4"/>
        <circle cx="480" cy="285" r="32" fill="none" stroke="url(#gold4)" stroke-width="1.5" stroke-dasharray="4 3"/>
        <text x="480" y="294" text-anchor="middle" fill="#f9e3a3" font-size="28" font-weight="700" font-family="serif">A</text>
        <text x="480" y="458" text-anchor="middle" fill="#f3d58a" font-size="20" font-family="sans-serif" letter-spacing="5">勃艮第火漆 · 仪式之礼</text>
      </svg>
    `),
  },
];
