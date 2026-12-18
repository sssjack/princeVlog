export const ISLAND_ZONES = [
  {
    id: 'dock',
    code: 'EX-00',
    name: '中央码头',
    enName: 'Central Dock',
    route: '/about',
    shortDesc: '登岛起点与馆长接待处，收藏着关于 Prince 的全部简介。',
    enterBlurb: '系好缆绳，认识一下这座小岛的建造者。',
    categories: [],
    position: [0, 0.9, 1.4],
    cameraTarget: [0, 1.1, 1.1],
    zoom: 1.85,
    accent: '#e05a2b',
    badge: '关于我',
    status: 'open',
  },
  {
    id: 'lighthouse',
    code: 'EX-01',
    name: '时间灯塔',
    enName: 'Time Lighthouse',
    route: '/timeline',
    altRoutes: ['/years'],
    shortDesc: '这里收藏着 2018–2026 值得记录的时刻与人生转折。',
    enterBlurb: '沿着旋转楼梯向上，翻看每一年的光束与航迹。',
    categories: ['年终总结', '年度总结'],
    position: [0.1, 2.35, -4.4],
    cameraTarget: [0.1, 2.6, -4.1],
    zoom: 1.9,
    accent: '#dc4a2d',
    badge: '时间轴 · 年度',
    status: 'open',
  },
  {
    id: 'forest',
    code: 'EX-02',
    name: '思想森林',
    enName: 'Thought Forest',
    route: '/articles',
    shortDesc: '这里存放着我的文章、想法和各种不成熟的思考。',
    enterBlurb: '推开林间图书馆的木门，听纸页沙沙作响。',
    categories: ['年终总结', '生活随笔', '技术'],
    position: [4.7, 1.45, -0.4],
    cameraTarget: [4.4, 1.75, -0.4],
    zoom: 1.9,
    accent: '#15803d',
    badge: '思想标本馆',
    status: 'open',
  },
  {
    id: 'bay',
    code: 'EX-03',
    name: '记忆海湾',
    enName: 'Memory Bay',
    route: '/gallery',
    altRoutes: ['/moments', '/trips'],
    shortDesc: '沙滩、胶片、拍立得与沿途的风景碎片都在这里晒太阳。',
    enterBlurb: '踩着温热的细沙，翻开晒干盐粒的旧相册。',
    categories: ['旅行', '生活'],
    position: [3.6, 0.72, 4.15],
    cameraTarget: [3.3, 0.95, 3.85],
    zoom: 1.95,
    accent: '#0284c7',
    badge: '生活切片展',
    status: 'open',
  },
  {
    id: 'bazaar',
    code: 'EX-04',
    name: '不正经集市',
    enName: 'Whimsical Bazaar',
    route: '/bazaar',
    shortDesc: '摩天轮、扭蛋语录机、无用按钮与翻车名场面博物馆。',
    enterBlurb: '别太严肃，这里贩卖幽默、自嘲与百分百真实。',
    categories: [],
    position: [-3.9, 1.05, 3.65],
    cameraTarget: [-3.6, 1.35, 3.35],
    zoom: 1.95,
    accent: '#d97706',
    badge: '趣味展区',
    status: 'open',
  },
  {
    id: 'mist',
    code: 'EX-99',
    name: '迷雾收藏岛',
    enName: 'Mist Vault Island',
    route: '/vault',
    shortDesc: '漂浮在西侧薄雾中的隐秘藏馆，集齐十件失踪展品即可登岛。',
    enterBlurb: '木桥已缓缓放下，欢迎进入荣誉探险家的秘密藏室。',
    categories: [],
    position: [-8.4, 1.15, -1.6],
    cameraTarget: [-8.0, 1.5, -1.4],
    zoom: 1.9,
    accent: '#0f766e',
    badge: '隐藏展区',
    status: 'locked',
  },
];

export function getZoneById(id) {
  return ISLAND_ZONES.find((zone) => zone.id === id) || null;
}

export function getZoneByPath(path) {
  if (path === '/about') return getZoneById('dock');
  if (path === '/timeline' || path === '/years' || path.startsWith('/year/')) return getZoneById('lighthouse');
  if (path === '/articles' || path.startsWith('/article/')) return getZoneById('forest');
  if (path === '/gallery' || path === '/moments' || path === '/trips' || path.startsWith('/trip/')) return getZoneById('bay');
  if (path === '/bazaar') return getZoneById('bazaar');
  if (path === '/vault') return getZoneById('mist');
  return null;
}

export const DAY_PERIODS = {
  morning: {
    id: 'morning',
    label: '早晨',
    short: '晨',
    skyTop: '#5ca9e6',
    skyMid: '#b9e3f9',
    skyBottom: '#fff3d6',
    fog: '#d7eef9',
    oceanDeep: '#18889e',
    oceanShallow: '#48c3c2',
    sunColor: '#fff1c9',
    sunIntensity: 2.1,
    sunPos: [14, 16, 10],
    hemiSky: '#c7ecff',
    hemiGround: '#d8b482',
    hemiIntensity: 1.05,
    fillColor: '#ffe0b5',
    fillIntensity: 0.45,
    windowEmissive: 0.12,
    beamOpacity: 0.06,
    starOpacity: 0,
    isDark: false,
  },
  afternoon: {
    id: 'afternoon',
    label: '下午',
    short: '午',
    skyTop: '#3e8ed0',
    skyMid: '#94d1f2',
    skyBottom: '#f7f1de',
    fog: '#c9e8f5',
    oceanDeep: '#0f7a96',
    oceanShallow: '#31b3bd',
    sunColor: '#fff6dc',
    sunIntensity: 2.35,
    sunPos: [11, 21, 13],
    hemiSky: '#bde6ff',
    hemiGround: '#c9a67a',
    hemiIntensity: 1.0,
    fillColor: '#d9f2ff',
    fillIntensity: 0.5,
    windowEmissive: 0.08,
    beamOpacity: 0.04,
    starOpacity: 0,
    isDark: false,
  },
  dusk: {
    id: 'dusk',
    label: '黄昏',
    short: '昏',
    skyTop: '#2c4875',
    skyMid: '#d97a54',
    skyBottom: '#ffd08a',
    fog: '#f2b88b',
    oceanDeep: '#1a526e',
    oceanShallow: '#4893a3',
    sunColor: '#ffad66',
    sunIntensity: 2.2,
    sunPos: [-16, 8, 9],
    hemiSky: '#ffb88c',
    hemiGround: '#6b4c42',
    hemiIntensity: 0.9,
    fillColor: '#6fa4cf',
    fillIntensity: 0.5,
    windowEmissive: 0.85,
    beamOpacity: 0.24,
    starOpacity: 0.32,
    isDark: false,
  },
  night: {
    id: 'night',
    label: '夜晚',
    short: '夜',
    skyTop: '#0b192c',
    skyMid: '#15314b',
    skyBottom: '#214d63',
    fog: '#142d44',
    oceanDeep: '#092234',
    oceanShallow: '#13465c',
    sunColor: '#b7d7ff',
    sunIntensity: 0.85,
    sunPos: [-12, 17, -9],
    hemiSky: '#3b6a96',
    hemiGround: '#1a2f2e',
    hemiIntensity: 0.62,
    fillColor: '#ffd285',
    fillIntensity: 0.35,
    windowEmissive: 1.45,
    beamOpacity: 0.42,
    starOpacity: 0.95,
    isDark: true,
  },
};

export const DAY_PERIOD_ORDER = ['morning', 'afternoon', 'dusk', 'night'];

export function detectLocalDayPeriod(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export const DAODAO_LINES = {
  welcome: [
    '欢迎来到我的小岛，参观免费，离开时请带走一点好心情。',
    '嗨，我是馆长岛岛！这里存着 2018 到 2026 的十万字真实航海日志。',
    '点击岛上的任何建筑就能登门参观，别忘了顺手找找十件失踪展品！',
  ],
  random: [
    '这里的东西都是我整理的，除了那些没整理的。',
    '神秘收藏岛暂不开放，馆长本人也不知道钥匙在哪里……也许在灯塔附近？',
    '听说 2018 年馆主借钱买下 1700 块的二手 ThinkPad，那算本馆镇馆之宝的起点。',
    '如果觉得累，可以去西南角的不正经集市按两下“没用的按钮”。',
    '试着戳一戳灯塔上的时钟、集市摩天轮、热气球，或者海面上漂着的小瓶子！',
    '按 Shift + R 可以收听人生群岛的馆内小广播哦。',
    '晚上记得把天色切到“夜晚”，建筑的窗户和灯塔光束会错落亮起来！',
    '刚在思想森林巡逻回来，有三本书又自己飞出书架了。',
    '点下面“时间机器”，可以把镜头直接拉向时间灯塔，瞬间穿越到任意一年。',
    '友情提示：在 2018、2021、2022、2024 和 2025 的长文里，都悄悄藏着小展品。',
  ],
  patrol: {
    dock: '回到中央码头值班啦，下一班船大概带着好消息。',
    lighthouse: '爬上时间灯塔的台阶，这里最适合回望 2018 到 2026。',
    forest: '思想森林今天风很轻，书页翻动的声音像海浪。',
    bay: '来记忆海湾吹吹风，顺便数数沙滩上的贝壳。',
    bazaar: '逛到不正经集市门口，那座小摩天轮转得正欢呢。',
    mist: '站在西侧木桥前张望……集齐 10 件展品桥就能放下啦！',
  },
  lockedMist: '神秘收藏岛还被浓雾锁着呢！先在岛上和各展厅找齐 10 件失踪展品，西侧木桥就会自动放下。',
  logoEgg: '哇！你发现了馆长专属暗号！全岛为你撒下一阵好运星雨！',
  bottleEgg: [
    '【漂流瓶】“把时间花在热爱的事情上，答案会慢慢长出来。”',
    '【漂流瓶】“2021 年 1 月，兜里剩 900 块开始啃代码——居然真的走出来了。”',
    '【漂流瓶】“人生就是旅行者 1 号，一场不能回头的漂浮宇宙探测之旅。”',
    '【漂流瓶】“焦虑的反义词是：具体。”',
    '【漂流瓶】“流水不争先，争的是滔滔不绝。”',
    '【漂流瓶】“对于恰当的提问者，当他在寻找答案时，答案也在寻找他。”',
  ],
  balloonEgg: '呼——！热气球喷了口火，差点把馆长的探险帽吹飞！',
  clockEgg: '铛——时间灯塔的大钟敲了一下！指针倒转了一秒，提醒你别忘了当年写下的梦。',
  ferrisEgg: '叮铃铃！摩天轮切换成“今日特快开心模式”，请抓紧扶手！',
  noticeEgg: '公告栏晃了晃，掉下来一条最新的馆内广播，快听！',
  celebrate: '恭喜！十件失踪展品全部归位，你已经成为本馆的荣誉探险家！',
  readingNudge: (count) => `馆长温馨提示：你已经读了 ${count} 篇文章啦，要不要去喝口水再继续探索？`,
  nightSleep: '呼噜……岛上的灯都亮了，馆长先打个小盹……',
  wakeUp: '唔！被你叫醒啦——馆长立刻整理好探险帽，继续为你带路！',
};

export const RADIO_BROADCASTS = [
  '「馆长正在整理昨天的混乱记录，请稍候。」',
  '「今日提醒：请勿触摸三号展柜，里面放着馆长的黑历史。」',
  '「今日展览：那些当年信誓旦旦，现在已经记不清的计划。」',
  '「叮咚——思想森林今日藏书十万余字，请勿在图书馆大声剧透 2026。」',
  '「叮咚——温馨提示：记忆海湾的拍立得刚晒好，注意脚下贝壳与小狗糖糖果果的脚印。」',
  '「叮咚——不正经集市特惠：“按一下也没用的按钮”限时免费，按满五次有惊喜。」',
  '「叮咚——时间灯塔气象台播报：无论此刻是晨光还是深夜，灯塔光束都在为你转动。」',
  '「叮咚——失物招领：本馆遗失十件关键展品，集齐者将获颁“荣誉探险家”并解锁迷雾收藏岛。」',
  '「叮咚——夜班提醒：如果看见馆长岛岛在码头打哈欠，别客气，点它一下就能叫醒。」',
];

export const TICKET_GREETINGS = [
  '愿你今天在别人的记忆里，也顺手拾起一点属于自己的光。',
  '参观免费，好奇心自备；慢一点走，好风景都在岔路上。',
  '没有哪个计划是一次写对的，但这并不妨碍我们继续出发。',
  '欢迎登岛。今天不打卡、不内卷，只负责四处逛逛。',
  '生活偶尔像场逆风局，好在岛上的风今天吹得很温柔。',
  '每一页旧日记录都在告诉你：那些以为过不去的坎，后来都成了故事。',
];

let audioCtx = null;

function ensureAudio() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playIslandChime(kind = 'tap', enabled = false) {
  if (!enabled) return;
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = {
      tap: [523.25],
      hover: [659.25],
      collect: [523.25, 659.25, 783.99, 1046.5],
      unlock: [392, 523.25, 659.25, 783.99, 1046.5, 1318.5],
      egg: [587.33, 739.99, 880, 1174.66],
      clock: [440, 554.37, 659.25],
      warp: [329.63, 440, 587.33, 880],
      locked: [246.94, 220],
    }[kind] || [523.25];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'locked' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(kind === 'hover' ? 0.025 : 0.06, now + idx * 0.065 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.3);
    });
  } catch {
    // Ignore audio errors on restricted devices.
  }
}
