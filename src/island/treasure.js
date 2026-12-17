import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'princevlog-island-treasure-v1';
const READ_KEY = 'princevlog-island-read-articles-v1';
const SYNC_EVENT = 'princevlog-treasure-sync';

export const TREASURE_EXHIBITS = [
  {
    id: 'golden-ticket',
    code: ' relic-01',
    name: '001 号泛黄船票',
    shortName: '特殊门票',
    zoneId: 'dock',
    zoneName: '中央码头',
    hint: '去 3D 岛屿的中央码头看看，那张发着金光的小船票就落在门票桌旁。',
    story: '印着“通往人生群岛”的初版船票，背面写着：参观免费，好奇心自备。',
    color: '#e05a2b',
    symbol: 'ticket',
  },
  {
    id: 'mini-camera',
    code: 'relic-02',
    name: '快门略紧的胶片机',
    shortName: '迷你相机',
    zoneId: 'bay',
    zoneName: '记忆海湾',
    hint: '逛逛「记忆海湾」或直接去「相册」展厅，留意海边悄悄闪亮的迷你相机。',
    story: '拍过沿途山海，也拍过糖糖和果果。虽然有时会漏光，但每张都很珍贵。',
    color: '#0284c7',
    symbol: 'camera',
  },
  {
    id: 'hidden-notebook',
    code: 'relic-03',
    name: '写满十条计划的 B5 笔记',
    shortName: '隐藏笔记',
    zoneId: 'forest',
    zoneName: '思想森林',
    hint: '前往「思想森林」或「文章」展厅，翻找那本夹在书页间的 B5 笔记本。',
    story: '2018 年 1 月 1 日，二十岁少年用 0.35 中性笔在一张 B5 纸上写下十条新年计划。',
    color: '#15803d',
    symbol: 'book',
  },
  {
    id: 'odd-badge',
    code: 'relic-04',
    name: '“按了也没用”铜徽章',
    shortName: '奇怪摆件',
    zoneId: 'bazaar',
    zoneName: '不正经集市',
    hint: '走进「不正经集市」，对着那颗“按一下也没用的按钮”多点几下试试！',
    story: '颁给对一切无用之物依然保持执着与幽默感的访客。',
    color: '#d97706',
    symbol: 'sparkles',
  },
  {
    id: 'mist-key',
    code: 'relic-05',
    name: '生锈的灯塔铜钥匙',
    shortName: '神秘钥匙',
    zoneId: 'lighthouse',
    zoneName: '时间灯塔',
    hint: '攀上「时间灯塔」或浏览「年度 / 时间轴」，在光束附近找到这把铜钥匙。',
    story: '沾着一点威海与深圳的海盐气息，正是放下西侧迷雾木桥的最后一把钥匙。',
    color: '#0f766e',
    symbol: 'key',
  },
];

function readState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { found: [], eggs: [], lastFound: null };
    const parsed = JSON.parse(raw);
    return {
      found: Array.isArray(parsed.found) ? parsed.found.filter((id) => TREASURE_EXHIBITS.some((e) => e.id === id)) : [],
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

export function recordArticleRead(slug) {
  if (!slug) return 0;
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const set = new Set(Array.isArray(list) ? list : []);
    set.add(slug);
    const next = [...set];
    window.localStorage.setItem(READ_KEY, JSON.stringify(next));
    return next.length;
  } catch {
    return 0;
  }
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

export function useTreasureGame() {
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

  const collect = useCallback((id) => collectExhibit(id), []);
  const has = useCallback((id) => state.found.includes(id), [state.found]);
  const unlocked = state.found.length >= TREASURE_EXHIBITS.length;

  return {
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
