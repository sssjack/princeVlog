import { YEAR_CHRONICLE } from '../yearChronicle.js';

/**
 * Resolve which Living Atlas background theme matches the current route.
 * Keeps every exhibition room visually distinct yet unified under Museum of My Life.
 */
export function resolveAtlasContext(path = '/') {
  if (path === '/') {
    return {
      pageTheme: 'home',
      code: 'ATLAS · 00',
      label: '海洋航海地图',
      yearWatermark: '',
      yearAccent: '',
      quiet: false,
    };
  }
  if (path === '/articles') {
    return {
      pageTheme: 'articles',
      code: 'LIB · EX-02',
      label: '私人收藏图书馆',
      yearWatermark: '',
      yearAccent: '',
      quiet: false,
    };
  }
  if (path.startsWith('/article/')) {
    const slug = path.replace('/article/', '').slice(0, 18).toUpperCase();
    return {
      pageTheme: 'article-detail',
      code: `FOLIO · ${slug || 'DOC'}`,
      label: '安静阅读空间',
      yearWatermark: '',
      yearAccent: '',
      quiet: true,
    };
  }
  if (path === '/years' || path === '/timeline' || path.startsWith('/year/')) {
    const yearKey = path.startsWith('/year/') ? path.split('/').pop() : '';
    const meta = yearKey ? YEAR_CHRONICLE[yearKey] : null;
    return {
      pageTheme: 'years',
      code: yearKey ? `CHRONICLE · ${yearKey}` : 'TIME · EX-01',
      label: '时间地图与星轨',
      yearWatermark: yearKey || '18—26',
      yearAccent: meta?.palette?.accent || '',
      quiet: false,
    };
  }
  if (path === '/gallery' || path === '/moments' || path === '/trips' || path.startsWith('/trip/')) {
    return {
      pageTheme: 'gallery',
      code: 'BAY · EX-03',
      label: '旅行手账与胶片',
      yearWatermark: '',
      yearAccent: '',
      quiet: false,
    };
  }
  if (path === '/bazaar') {
    return {
      pageTheme: 'bazaar',
      code: 'BAZAAR · EX-04',
      label: '趣味手账涂鸦',
      yearWatermark: '',
      yearAccent: '',
      quiet: false,
    };
  }
  return {
    pageTheme: 'about',
    code: 'DOCK · EX-00',
    label: '馆长航海档案',
    yearWatermark: '',
    yearAccent: '',
    quiet: false,
  };
}

export const ATLAS_EGG_MESSAGES = {
  'atlas-islet': '【地图彩蛋】你在等高线深处发现了一座未标名的袖珍浮岛！',
  'atlas-fish': '【海湾彩蛋】噗通！一只躲在页边水彩里打盹的小鱼对你吐了个泡泡。',
  'atlas-paw': '【档案彩蛋】坐标 37°N 发现一枚湿漉漉的岛岛爪印——馆长刚刚路过这里！',
  'atlas-compass': '【星轨彩蛋】袖珍罗盘轻轻转了一圈：无论顺风逆风，指针始终指向热爱。',
};
