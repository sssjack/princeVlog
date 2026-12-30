import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TICKET_GREETINGS } from './config.js';

export const TreasureEnabled = createContext(true);
const STORAGE_KEY = 'princevlog-island-treasure-v1';
const READ_KEY = 'princevlog-island-read-articles-v1';
const RECENT_KEY = 'princevlog-recent-reads-v1';
const TICKET_KEY = 'princevlog-visitor-ticket-v1';
const SYNC_EVENT = 'princevlog-treasure-sync';
const RECENT_EVENT = 'princevlog-recent-sync';

/**
 * 10 hidden museum exhibits grounded in real published articles & site spaces.
 * 5 appear as distinct sculpted 3D models on the island (and mirrored on subpages);
 * 5 are tucked inside specific exhibition pages / interactive props.
 */
export const TREASURE_EXHIBITS = [
  {
    id: 'golden-ticket',
    code: 'RELIC-01',
    name: '001 号泛黄船票',
    shortName: '泛黄船票',
    zoneId: 'dock',
    zoneName: '中央码头',
    route: '/about',
    onIsland: true,
    hint: '去 3D 岛屿的中央码头门票桌旁看看，或前往「关于我」展厅也能拾取。',
    story: '印着“通往人生群岛”的初版船票，背面写着：参观免费，好奇心自备。',
    color: '#e05a2b',
    symbol: 'ticket',
  },
  {
    id: 'mini-camera',
    code: 'RELIC-02',
    name: '快门略紧的胶片机',
    shortName: '迷你相机',
    zoneId: 'bay',
    zoneName: '记忆海湾',
    route: '/gallery',
    onIsland: true,
    hint: '逛逛 3D 岛屿「记忆海湾」或直接去「相册」展厅，留意悄悄闪亮的迷你相机。',
    story: '拍过沿途山海，也拍过糖糖和果果。虽然有时会漏光，但每张都很珍贵。',
    color: '#0284c7',
    symbol: 'camera',
  },
  {
    id: 'hidden-notebook',
    code: 'RELIC-03',
    name: '写满十条计划的 B5 笔记',
    shortName: 'B5 笔记',
    zoneId: 'forest',
    zoneName: '思想森林',
    route: '/articles',
    onIsland: true,
    hint: '前往 3D 岛屿「思想森林」图书馆旁，或在「文章」档案页翻找这本笔记本。',
    story: '2018 年 1 月 1 日，二十岁少年用 0.35 中性笔在 B5 纸上写下十条新年计划。',
    color: '#15803d',
    symbol: 'book',
  },
  {
    id: 'odd-badge',
    code: 'RELIC-04',
    name: '“按了也没用”铜徽章',
    shortName: '无用徽章',
    zoneId: 'bazaar',
    zoneName: '不正经集市',
    route: '/bazaar',
    onIsland: false,
    hint: '走进「不正经集市」，对着那颗“按一下也没用的按钮”连续按下 5 次试试！',
    story: '颁给对一切无用之物依然保持执着与幽默感的访客。',
    color: '#d97706',
    symbol: 'sparkles',
  },
  {
    id: 'mist-key',
    code: 'RELIC-05',
    name: '生锈的灯塔铜钥匙',
    shortName: '灯塔钥匙',
    zoneId: 'lighthouse',
    zoneName: '时间灯塔',
    route: '/years',
    onIsland: true,
    hint: '攀上 3D 岛屿「时间灯塔」或浏览「年度 / 时间轴」，在光束附近找到它。',
    story: '沾着一点威海与深圳的海盐气息，正是放下西侧迷雾木桥的最后一把钥匙。',
    color: '#0f766e',
    symbol: 'key',
  },
  {
    id: 'thinkpad-mini',
    code: 'RELIC-06',
    name: '二手 ThinkPad 模型',
    shortName: '二手电脑',
    zoneId: 'forest',
    zoneName: '思想森林 · 2018',
    route: '/article/zhe-yi-nian-wo-de-2018',
    onIsland: false,
    hint: '翻开《这一年--我的2018》或 2018 年度档案，寻找那台“未来几年主要生产力”。',
    story: '2018 年 4 月，花 1700 元买下的第一台二手 ThinkPad，敲开了后来所有技能的大门。',
    color: '#b45309',
    symbol: 'laptop',
  },
  {
    id: 'nine-hundred-coin',
    code: 'RELIC-07',
    name: '九百元备忘纪念币',
    shortName: '900 元币',
    zoneId: 'forest',
    zoneName: '思想森林 · 2021',
    route: '/article/zhe-yi-nian-wo-de-2021',
    onIsland: false,
    hint: '前往《这一年--我的2021》或 2021 年度档案，它藏在退租后泡书店学代码的起点。',
    story: '2021 年初退掉办公室、交完一半学费后手里只剩 900 元，却成了《面壁计划》的起点。',
    color: '#1d4ed8',
    symbol: 'coins',
  },
  {
    id: 'harmonica-2022',
    code: 'RELIC-08',
    name: '解压用十孔口琴',
    shortName: '小口琴',
    zoneId: 'forest',
    zoneName: '思想森林 · 2022',
    route: '/article/zhe-yi-nian-wo-de-2022',
    onIsland: false,
    hint: '去《这一年--我的2022》或 2022 年度档案里找找，那是高压日子里解锁的第一件乐器。',
    story: '在三下深圳与“黑色十月”的起伏之间，下班后吹几首曲子成了最实在的解压方式。',
    color: '#059669',
    symbol: 'music',
  },
  {
    id: 'flashlight-2024',
    code: 'RELIC-09',
    name: '夜爬黄山小手电',
    shortName: '夜爬手电',
    zoneId: 'bazaar',
    zoneName: '西南岸 · 2024',
    route: '/article/my-2024-year-review',
    onIsland: true,
    hint: '留意 3D 岛屿「不正经集市」旁的发光物件，或翻开《这一年--我的2024》与 2024 档案。',
    story: '2024 年 10 月小雨夜爬黄山、告别深漂返威的见证——前路再陡，亮着灯就能走过去。',
    color: '#b91c1c',
    symbol: 'flashlight',
  },
  {
    id: 'emei-compass',
    code: 'RELIC-10',
    name: '峨眉 22 小时登山徽',
    shortName: '登山徽章',
    zoneId: 'lighthouse',
    zoneName: '时间灯塔 · 2025',
    route: '/article/my-2025-year-review',
    onIsland: false,
    hint: '打开《这一年--我的2025》或 2025 年度档案，在登顶海拔 3000+ 米的记录旁藏着它。',
    story: '2025 年 9 月耗时 22 小时徒步登顶峨眉山，同一年也完成了五年工学学士长征。',
    color: '#0369a1',
    symbol: 'mountain',
  },
];

export const TOTAL_TREASURE_COUNT = TREASURE_EXHIBITS.length;

function readState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { found: [], eggs: [], lastFound: null };
    const parsed = JSON.parse(raw);
    return {
      found: Array.isArray(parsed.found)
        ? [...new Set(parsed.found)].filter((id) => TREASURE_EXHIBITS.some((e) => e.id === id))
        : [],
      eggs: Array.isArray(parsed.eggs) ? parsed.eggs : [],
      lastFound: parsed.lastFound || null,
    };
  } catch {
    return { found: [], eggs: [], lastFound: null };
  }
}

function writeState(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
  }
}

export function collectExhibit(id) {
  const exhibit = TREASURE_EXHIBITS.find((item) => item.id === id);
  if (!exhibit) return { added: false, unlockedNow: false, exhibit: null, count: 0 };
  const current = readState();
  if (current.found.includes(id)) {
    return { added: false, unlockedNow: false, exhibit, count: current.found.length };
  }
  const nextFound = [...current.found, id];
  const unlockedNow = nextFound.length === TREASURE_EXHIBITS.length;
  const next = { ...current, found: nextFound, lastFound: id };
  writeState(next);
  return { added: true, unlockedNow, exhibit, count: nextFound.length };
}

export function recordEasterEgg(id) {
  const current = readState();
  if (current.eggs.includes(id)) return false;
  writeState({ ...current, eggs: [...current.eggs, id] });
  return true;
}

export function resetTreasureProgress() {
  writeState({ found: [], eggs: [], lastFound: null });
}

export function getRelicForArticleSlug(slug) {
  if (!slug) return null;
  const map = {
    'zhe-yi-nian-wo-de-2018': 'thinkpad-mini',
    'zhe-yi-nian-wo-de-2021': 'nine-hundred-coin',
    'zhe-yi-nian-wo-de-2022': 'harmonica-2022',
    'my-2024-year-review': 'flashlight-2024',
    'my-2025-year-review': 'emei-compass',
  };
  return map[slug] || null;
}

export function getRelicForYear(year) {
  const map = {
    '2018': 'thinkpad-mini',
    '2021': 'nine-hundred-coin',
    '2022': 'harmonica-2022',
    '2024': 'flashlight-2024',
    '2025': 'emei-compass',
  };
  return map[String(year || '')] || null;
}

/**
 * Backward-compatible article read recorder.
 * Accepts either a slug string or an article metadata object { slug, title, year, categoryName }.
 */
export function recordArticleRead(articleOrSlug) {
  const isObj = articleOrSlug && typeof articleOrSlug === 'object';
  const slug = isObj ? articleOrSlug.slug : articleOrSlug;
  if (!slug) return 0;
  let total = 0;
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const set = new Set(Array.isArray(list) ? list : []);
    set.add(slug);
    const next = [...set];
    window.localStorage.setItem(READ_KEY, JSON.stringify(next));
    total = next.length;
  } catch {
    total = 0;
  }

  try {
    const rawRecent = window.localStorage.getItem(RECENT_KEY);
    const prev = rawRecent ? JSON.parse(rawRecent) : [];
    const entry = {
      slug,
      title: (isObj && articleOrSlug.title) || slug,
      year: (isObj && articleOrSlug.year) ? String(articleOrSlug.year) : '',
      categoryName: (isObj && articleOrSlug.categoryName) || '',
      readAt: new Date().toISOString(),
    };
    const filtered = (Array.isArray(prev) ? prev : []).filter((item) => item && item.slug !== slug);
    const nextRecent = [entry, ...filtered].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(RECENT_EVENT, { detail: nextRecent }));
    }
  } catch {
    // Ignore storage errors.
  }
  return total;
}

export function getRecentReads() {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((item) => item?.slug) : [];
  } catch {
    return [];
  }
}

export function clearRecentReads() {
  try {
    window.localStorage.removeItem(RECENT_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(RECENT_EVENT, { detail: [] }));
    }
  } catch {
    // Ignore.
  }
}

export function useRecentReads() {
  const [items, setItems] = useState(getRecentReads);
  useEffect(() => {
    const onSync = (e) => setItems(Array.isArray(e.detail) ? e.detail : getRecentReads());
    const onStorage = (e) => { if (e.key === RECENT_KEY) setItems(getRecentReads()); };
    window.addEventListener(RECENT_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(RECENT_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return { items, clear: clearRecentReads };
}

export function getReadArticleCount() {
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}

function todayKey(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('.');
}

function makeTicketRecord(issuedDate) {
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  const greeting = TICKET_GREETINGS[Math.floor(Math.random() * TICKET_GREETINGS.length)];
  return {
    serial: `RND-${issuedDate.replaceAll('.', '')}-${rand}`,
    issuedDate,
    greeting,
    seen: false,
  };
}

let memoryTicket = null;

function storeTicket(ticket) {
  memoryTicket = ticket;
  try { window.localStorage.setItem(TICKET_KEY, JSON.stringify(ticket)); } catch {}
}

export function getOrCreateVisitorTicket() {
  const today = todayKey();
  let ticket = memoryTicket;
  try {
    const raw = window.localStorage.getItem(TICKET_KEY);
    if (raw) ticket = JSON.parse(raw);
  } catch {}
  if (ticket?.serial && ticket.issuedDate === today) return { ticket, isNew: false };
  const fresh = makeTicketRecord(today);
  storeTicket(fresh);
  return { ticket: fresh, isNew: true };
}

export function updateVisitorTicket(patch) {
  const next = { ...getOrCreateVisitorTicket().ticket, ...patch };
  storeTicket(next);
  return next;
}

export function useTreasureGame() {
  const enabled = useContext(TreasureEnabled);
  const [state, setState] = useState(readState);

  useEffect(() => {
    const onSync = (event) => {
      setState(event.detail || readState());
    };
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) setState(readState());
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const collect = useCallback((id) => enabled ? collectExhibit(id) : { added: false }, [enabled]);
  const has = useCallback((id) => state.found.includes(id), [state.found]);
  const unlocked = enabled && state.found.length >= TREASURE_EXHIBITS.length;

  return {
    enabled,
    exhibits: TREASURE_EXHIBITS,
    found: state.found,
    eggs: state.eggs,
    count: state.found.length,
    total: TREASURE_EXHIBITS.length,
    unlocked,
    has,
    collect,
    recordEgg: recordEasterEgg,
    reset: resetTreasureProgress,
  };
}
