import { getArticleReviewSourceHash } from './aiReview.js';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { locationForIp } from './geo.js';
import { CONTENT_KINDS, normalizeEntry, isPublic, articleYear } from './content.js';
import { astraHash, canReview, currentAstraReview } from './astraReview.js';

const MAX_VISITS = 10000;

function now() {
  return new Date().toISOString();
}

function id() {
  return crypto.randomUUID();
}

function cleanText(value, fallback = '') {
  return String(value ?? fallback).trim();
}

function toBool(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function toPosition(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function displayProvince(visit) {
  const province = cleanText(visit.province);
  const country = cleanText(visit.country);
  if (!province || province === '??' || province === '未知' || province === country || /^[A-Z]{2}$/.test(province)) {
    return locationForIp(visit.ip).province;
  }
  return province;
}

function displayCountry(visit) {
  const country = cleanText(visit.country);
  if (!country || country === '??') {
    return locationForIp(visit.ip).country;
  }
  return country;
}

function dateOnly(value) {
  const text = cleanText(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return now().slice(0, 10);
}

function normalizeAiReview(value, timestamp = now()) {
  const review = value && typeof value === 'object' ? value : {};
  const status = ['pending', 'ready', 'failed'].includes(review.status) ? review.status : 'pending';
  return {
    status,
    content: cleanText(review.content),
    sourceHash: cleanText(review.sourceHash),
    model: cleanText(review.model),
    formatVersion: cleanText(review.formatVersion),
    error: cleanText(review.error),
    updatedAt: cleanText(review.updatedAt, timestamp)
  };
}

function normalizeAnnualTimelineInsight(value, timestamp = now()) {
  const insight = value && typeof value === 'object' ? value : {};
  const status = ['pending', 'ready', 'failed'].includes(insight.status) ? insight.status : 'pending';
  const list = (items) => (Array.isArray(items) ? items.map((item) => cleanText(item)).filter(Boolean).slice(0, 5) : []);
  return {
    status,
    overall: cleanText(insight.overall),
    personalEvaluation: cleanText(insight.personalEvaluation),
    strengths: list(insight.strengths),
    weaknesses: list(insight.weaknesses),
    suggestions: list(insight.suggestions),
    sourceHash: cleanText(insight.sourceHash),
    model: cleanText(insight.model),
    formatVersion: cleanText(insight.formatVersion),
    error: cleanText(insight.error),
    updatedAt: cleanText(insight.updatedAt, timestamp)
  };
}

function normalizeTimelineEventTitles(value, timestamp = now()) {
  const state = value && typeof value === 'object' ? value : {};
  const status = ['pending', 'ready', 'failed'].includes(state.status) ? state.status : 'pending';
  const titles = {};
  if (state.titles && typeof state.titles === 'object') {
    for (const [key, title] of Object.entries(state.titles)) {
      const cleanKey = cleanText(key);
      const cleanTitle = cleanText(title);
      if (cleanKey && cleanTitle) titles[cleanKey] = cleanTitle;
    }
  }
  return {
    status,
    titles,
    sourceHash: cleanText(state.sourceHash),
    model: cleanText(state.model),
    formatVersion: cleanText(state.formatVersion),
    error: cleanText(state.error),
    updatedAt: cleanText(state.updatedAt, timestamp)
  };
}

function normalizeBackgroundPhoto(value, index = 0, timestamp = now()) {
  const photo = value && typeof value === 'object' ? value : {};
  const createdAt = cleanText(photo.createdAt, timestamp);
  return {
    id: cleanText(photo.id, id()),
    title: cleanText(photo.title, '未命名背景'),
    imageUrl: cleanText(photo.imageUrl),
    position: toPosition(photo.position, index * 10),
    createdAt,
    updatedAt: cleanText(photo.updatedAt, createdAt)
  };
}

function sortBackgroundPhotos(photos) {
  return [...photos].sort((a, b) => (
    toPosition(a.position) - toPosition(b.position)
    || new Date(a.createdAt) - new Date(b.createdAt)
  ));
}

function pendingAiReview(previous, timestamp = now()) {
  const review = normalizeAiReview(previous, timestamp);
  return {
    ...review,
    status: 'pending',
    sourceHash: '',
    error: '',
    updatedAt: timestamp
  };
}

function normalizeArticle(article) {
  return {
    ...article,
    visibility: article.visibility === 'private' ? 'private' : 'public',
    year: articleYear(article),
    aiReview: normalizeAiReview(article?.aiReview, article?.updatedAt || now())
  };
}

function makeSlug(value, fallback) {
  const slug = cleanText(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || fallback || id().slice(0, 8);
}

function demoContent() {
  const categoryId = id();
  const articleId = id();
  const albumId = id();
  const createdAt = now();

  return {
    categories: [
      {
        id: categoryId,
        name: '生活随笔',
        slug: 'life-notes',
        description: '日常、观点和阶段性的想法。',
        createdAt,
        updatedAt: createdAt
      }
    ],
    articles: [
      {
        id: articleId,
        title: '欢迎来到 PrinceVlog',
        subtitle: '第一篇文章，也是新的开始',
        slug: 'welcome-to-princevlog',
        coverUrl: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80',
        categoryId,
        content: '# 欢迎\n\n这里会记录我的文章、照片和一路上的观察。\n\n- 文章支持 Markdown\n- 后台可以维护分类、封面和推荐\n- 访客可以评论，我可以在后台回复',
        excerpt: '一个新的个人博客开始运转。',
        recommended: true,
        status: 'published',
        viewCount: 0,
        createdAt,
        updatedAt: createdAt
      }
    ],
    albums: [
      {
        id: albumId,
        title: '示例相簿',
        folder: 'featured',
        description: '上线后可在后台上传自己的照片。',
        coverUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
        createdAt,
        updatedAt: createdAt
      }
    ],
    photos: [
      {
        id: id(),
        albumId,
        title: '城市光影',
        caption: '夜色里的线条和秩序。',
        imageUrl: 'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1000&q=80',
        shotAt: dateOnly(createdAt),
        createdAt,
        updatedAt: createdAt
      }
    ]
  };
}

const DEFAULT_ABOUT = {
  avatarUrl: '',
  badgeText: '馆主 Prince · 威海 → 深圳 → 济南',
  heading: '你好，我是 Prince',
  bioParagraphs: [
    '一个写代码、也认真给生活做档案的普通人。从 2018 年借钱买下第一台二手 ThinkPad 开始，我在流水线、客服、创业、退租转行、三次深漂和五年自考之间一路闯关——踩过不少坑，但也靠着笨办法和一点点不服输，把很多当年觉得够不着的目标一点点变成了现实。',
    '这座「人生群岛」不是一份光鲜的履历表，而是我持续扩建的私人数字博物馆：里面收着 2018 到 2026 的十万余字年终总结、沿途照片、爬过的山，以及那些当时觉得天塌了、回头看却忍不住发笑的弯路。'
  ],
  quote: '人生就像旅行者 1 号，一场不能回头的深空探测之旅；走得慢一点没关系，只要还在诚实记录、继续出发，普通人也能把路越走越宽。',
  tags: ['写代码也写生活', '八年年终总结作者', '长期主义与复盘控', '徒步爬山爱好者', '人生群岛馆主'],
  socialLinks: [
    { label: 'GitHub', url: 'https://github.com/sssjack' },
    { label: '知乎', url: 'https://www.zhihu.com/people/68505a0583a497cb4f7dc67fe37869d7' }
  ]
};

const VALID_ISLAND_PERIODS = ['auto', 'morning', 'afternoon', 'dusk', 'night'];

function defaultSettings() {
  return {
    siteTitle: 'PrinceVlog',
    heroTitle: '写代码，也记录生活。',
    heroSubtitle: '记录一路上的见闻、灵感、照片和长期主义。',
    ownerName: 'Prince',
    mottoes: [
      '把时间花在热爱的事情上，答案会慢慢长出来。',
      '看见更大的世界，也照顾好眼前的生活。',
      '保持好奇，保持清醒，保持向前。'
    ],
    announcement: {
      enabled: false,
      text: '',
      link: ''
    },
    features: {
      dailyExhibit: true,
      museumRadio: true,
      aiChat: true,
      guestbook: true,
      comments: true,
      treasureGame: true
    },
    island: {
      defaultPeriod: 'auto'
    },
    radioBroadcasts: [],
    bazaarQuotes: [],
    aiChat: {
      welcomeMessage: '嗨，我会翻 Prince 已发布的文章来回答。文章里没写清楚的事，我会老实说不知道，再建议你问他本人。',
      suggestedQuestions: [
        'Prince 这几年最大的变化是什么？',
        '他经历过哪些重要转折？',
        '他是一个什么样的人？'
      ]
    },
    guestbookIntro: '路过也好，常来也好，留句话再走吧。',
    about: {
      ...DEFAULT_ABOUT,
      bioParagraphs: [...DEFAULT_ABOUT.bioParagraphs],
      tags: [...DEFAULT_ABOUT.tags],
      socialLinks: DEFAULT_ABOUT.socialLinks.map((item) => ({ ...item }))
    }
  };
}

function normalizeSettings(input, previous) {
  const base = previous ? previous : defaultSettings();
  const src = input && typeof input === 'object' ? input : {};
  const cleanList = (arr, fallback, limit = 30) => (
    Array.isArray(arr)
      ? arr.map((item) => cleanText(item)).filter(Boolean).slice(0, limit)
      : fallback
  );
  const rawFeatures = src.features && typeof src.features === 'object' ? src.features : {};
  const baseFeatures = { ...defaultSettings().features, ...(base.features || {}) };
  const features = Object.fromEntries(
    Object.keys(baseFeatures).map((key) => [
      key,
      rawFeatures[key] === undefined ? Boolean(baseFeatures[key]) : toBool(rawFeatures[key])
    ])
  );

  const rawAnnouncement = src.announcement && typeof src.announcement === 'object' ? src.announcement : {};
  const baseAnnouncement = { ...defaultSettings().announcement, ...(base.announcement || {}) };
  const announcementLink = rawAnnouncement.link === undefined ? baseAnnouncement.link : cleanText(rawAnnouncement.link);

  const rawIsland = src.island && typeof src.island === 'object' ? src.island : {};
  const baseIsland = { ...defaultSettings().island, ...(base.island || {}) };
  const nextPeriod = cleanText(rawIsland.defaultPeriod, baseIsland.defaultPeriod);

  const rawAiChat = src.aiChat && typeof src.aiChat === 'object' ? src.aiChat : {};
  const baseAiChat = { ...defaultSettings().aiChat, ...(base.aiChat || {}) };

  const rawAbout = src.about && typeof src.about === 'object' ? src.about : {};
  const baseAbout = { ...defaultSettings().about, ...(base.about || {}) };

  const normalizeQuotes = (items, fallback) => {
    if (!Array.isArray(items)) return fallback;
    return items
      .map((item) => ({
        text: cleanText(item?.text),
        source: cleanText(item?.source, '馆藏语录')
      }))
      .filter((item) => item.text)
      .slice(0, 40);
  };

  const normalizeLinks = (items, fallback) => {
    if (!Array.isArray(items)) return fallback;
    return items
      .map((item) => ({
        label: cleanText(item?.label),
        url: cleanText(item?.url)
      }))
      .filter((item) => item.label && /^(https?:\/\/|mailto:)/i.test(item.url))
      .slice(0, 12);
  };

  return {
    siteTitle: src.siteTitle === undefined ? base.siteTitle : cleanText(src.siteTitle, 'PrinceVlog'),
    heroTitle: src.heroTitle === undefined ? (base.heroTitle || '写代码，也记录生活。') : cleanText(src.heroTitle, '写代码，也记录生活。'),
    heroSubtitle: src.heroSubtitle === undefined ? base.heroSubtitle : cleanText(src.heroSubtitle),
    ownerName: src.ownerName === undefined ? base.ownerName : cleanText(src.ownerName, 'Prince'),
    mottoes: cleanList(src.mottoes, base.mottoes || defaultSettings().mottoes, 30),
    announcement: {
      enabled: rawAnnouncement.enabled === undefined ? Boolean(baseAnnouncement.enabled) : toBool(rawAnnouncement.enabled),
      text: rawAnnouncement.text === undefined ? baseAnnouncement.text : cleanText(rawAnnouncement.text).slice(0, 240),
      link: announcementLink && (/^(https?:\/\/|\/)/i.test(announcementLink)) ? announcementLink.slice(0, 300) : ''
    },
    features,
    island: {
      defaultPeriod: VALID_ISLAND_PERIODS.includes(nextPeriod) ? nextPeriod : 'auto'
    },
    radioBroadcasts: cleanList(src.radioBroadcasts, base.radioBroadcasts || [], 30),
    bazaarQuotes: normalizeQuotes(src.bazaarQuotes, base.bazaarQuotes || []),
    aiChat: {
      welcomeMessage: rawAiChat.welcomeMessage === undefined ? baseAiChat.welcomeMessage : cleanText(rawAiChat.welcomeMessage),
      suggestedQuestions: cleanList(rawAiChat.suggestedQuestions, baseAiChat.suggestedQuestions || defaultSettings().aiChat.suggestedQuestions, 10)
    },
    guestbookIntro: src.guestbookIntro === undefined ? (base.guestbookIntro || defaultSettings().guestbookIntro) : cleanText(src.guestbookIntro),
    about: {
      avatarUrl: rawAbout.avatarUrl === undefined ? baseAbout.avatarUrl : cleanText(rawAbout.avatarUrl),
      badgeText: rawAbout.badgeText === undefined ? baseAbout.badgeText : cleanText(rawAbout.badgeText),
      heading: rawAbout.heading === undefined ? baseAbout.heading : cleanText(rawAbout.heading),
      bioParagraphs: cleanList(rawAbout.bioParagraphs, baseAbout.bioParagraphs || DEFAULT_ABOUT.bioParagraphs, 8),
      quote: rawAbout.quote === undefined ? baseAbout.quote : cleanText(rawAbout.quote),
      tags: cleanList(rawAbout.tags, baseAbout.tags || DEFAULT_ABOUT.tags, 16),
      socialLinks: normalizeLinks(rawAbout.socialLinks, baseAbout.socialLinks || DEFAULT_ABOUT.socialLinks)
    }
  };
}

function defaultData(seedDemo = false) {
  const demo = seedDemo ? demoContent() : {};

  return {
    settings: defaultSettings(),
    categories: demo.categories || [],
    articles: (demo.articles || []).map(normalizeArticle),
    albums: demo.albums || [],
    photos: demo.photos || [],
    backgroundPhotos: demo.backgroundPhotos || [],
    comments: [],
    messages: [],
    visits: [],
    annualTimelineInsight: normalizeAnnualTimelineInsight(null),
    timelineEventTitles: normalizeTimelineEventTitles(null)
  };
}

function normalizeData(data) {
  const base = defaultData();
  return {
    ...base,
    ...data,
    settings: normalizeSettings(data?.settings, base.settings),
    ...Object.fromEntries(CONTENT_KINDS.map(k => [k, Array.isArray(data?.[k]) ? data[k] : []])),
    revisions: data?.revisions || {},
    drafts: data?.drafts || {},
    categories: Array.isArray(data?.categories) ? data.categories : [],
    articles: Array.isArray(data?.articles) ? data.articles.map(normalizeArticle) : [],
    albums: Array.isArray(data?.albums) ? data.albums : [],
    photos: Array.isArray(data?.photos) ? data.photos : [],
    backgroundPhotos: Array.isArray(data?.backgroundPhotos)
      ? data.backgroundPhotos.map((photo, index) => normalizeBackgroundPhoto(photo, index)).filter((photo) => photo.imageUrl)
      : [],
    comments: Array.isArray(data?.comments) ? data.comments : [],
    messages: Array.isArray(data?.messages) ? data.messages : [],
    visits: Array.isArray(data?.visits) ? data.visits : [],
    annualTimelineInsight: normalizeAnnualTimelineInsight(data?.annualTimelineInsight),
    timelineEventTitles: normalizeTimelineEventTitles(data?.timelineEventTitles)
  };
}

function createVisit(input) {
  const ip = cleanText(input.ip, 'unknown');
  const location = locationForIp(ip);
  return {
    id: id(),
    ip,
    country: cleanText(input.country, location.country),
    province: cleanText(input.province, location.province),
    path: cleanText(input.path, '/'),
    method: cleanText(input.method, 'GET'),
    statusCode: Number(input.statusCode || 0),
    userAgent: cleanText(input.userAgent).slice(0, 300),
    createdAt: input.createdAt || now()
  };
}

export function createStore(dbPath, { seedDemo = false } = {}) {
  let data = null;
  let writeChain = Promise.resolve();

  async function persist() {
    await mkdir(path.dirname(dbPath), { recursive: true });
    const tmpPath = `${dbPath}.${process.pid}.tmp`;
    await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await rename(tmpPath, dbPath);
  }

  function enqueueWrite(fn) {
    const operation = writeChain.then(async () => {
      const result = await fn();
      await persist();
      return result;
    });
    writeChain = operation.catch(() => {});
    return operation;
  }

  function categoryFor(article) {
    return data.categories.find((category) => category.id === article.categoryId) || null;
  }

  function projectArticle(article) {
    const category = categoryFor(article);
    return {
      ...article,
      categoryName: category?.name || '未分类',
      categorySlug: category?.slug || '',
      year: articleYear(article)
    };
  }

  function extractAnnualArticleYear(article) {
    const title = cleanText(article?.title);
    const titleMatch = title.match(/\u8fd9\u4e00\u5e74--.*?(20\d{2})/u);
    if (titleMatch) return Number(titleMatch[1]);

    const slug = cleanText(article?.slug).toLowerCase();
    const slugPatterns = [
      /^my-(20\d{2})-year-review$/,
      /^zhe-yi-nian-wo-de-(20\d{2})$/
    ];
    for (const pattern of slugPatterns) {
      const match = slug.match(pattern);
      if (match) return Number(match[1]);
    }

    return null;
  }

  function articleUpdatedTime(article) {
    const timestamp = Date.parse(article?.updatedAt);
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  function articleSortTime(article) {
    const annualYear = extractAnnualArticleYear(article);
    if (annualYear) return Date.UTC(annualYear, 11, 31, 23, 59, 59);
    return articleUpdatedTime(article);
  }

  function compareArticles(a, b) {
    const bySortTime = articleSortTime(b) - articleSortTime(a);
    if (bySortTime !== 0) return bySortTime;

    const byUpdatedAt = articleUpdatedTime(b) - articleUpdatedTime(a);
    if (byUpdatedAt !== 0) return byUpdatedAt;

    return cleanText(a?.title).localeCompare(cleanText(b?.title), 'zh-Hans-CN');
  }

  function assertUniqueSlug(collection, slug, currentId) {
    const exists = collection.some((item) => item.slug === slug && item.id !== currentId);
    if (exists) {
      throw new Error(`slug already exists: ${slug}`);
    }
  }

  const api = {
    async init() {
      await mkdir(path.dirname(dbPath), { recursive: true });
      try {
        const raw = await readFile(dbPath, 'utf8');
        data = normalizeData(JSON.parse(raw));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        data = normalizeData(defaultData(seedDemo));
        await persist();
      }
      return api;
    },

    async listEntries(kind, { includePrivate = false } = {}) {
      if (!CONTENT_KINDS.includes(kind)) throw new Error('未知栏目');
      const articles = data.articles.filter(a => a.status === 'published' && isPublic(a));
      const albums = data.albums.filter(isPublic);
      return data[kind].filter(entry => includePrivate || isPublic(entry)).map(entry => includePrivate ? entry : ({
        ...entry,
        articleIds: entry.articleIds.filter(id => articles.some(a => a.id === id)),
        albumIds: entry.albumIds.filter(id => albums.some(a => a.id === id)),
        photoIds: entry.photoIds.filter(id => data.photos.some(p => p.id === id && albums.some(a => a.id === p.albumId)))
      })).sort((a, b) => b.date.localeCompare(a.date));
    },

    async saveEntry(kind, entryId, input) {
      if (!CONTENT_KINDS.includes(kind)) throw new Error('未知栏目');
      return enqueueWrite(async () => {
        const previous = entryId ? data[kind].find(entry => entry.id === entryId) : null;
        if (entryId && !previous) throw new Error('记录不存在');
        const fields = normalizeEntry(input, previous || {});
        if (kind === 'moments' && !fields.content && !fields.imageUrl) throw new Error('请写一句话或添加一张照片');
        if (kind !== 'moments' && !fields.title) throw new Error('请填写标题');
        if (kind === 'years' && data.years.some(entry => entry.year === fields.year && entry.id !== entryId)) throw new Error('该年份已有档案，请编辑现有记录');
        const entry = { ...fields, id: previous?.id || id(), createdAt: previous?.createdAt || now(), updatedAt: now() };
        data[kind] = previous ? data[kind].map(item => item.id === entryId ? entry : item) : [...data[kind], entry];
        return entry;
      });
    },

    async deleteEntry(kind, entryId) {
      if (!CONTENT_KINDS.includes(kind)) throw new Error('未知栏目');
      return enqueueWrite(async () => {
        data[kind] = data[kind].filter(entry => entry.id !== entryId);
        return { ok: true };
      });
    },

    async getRevisions(articleId) { return data.revisions[articleId] || []; },
    async getDraft(key) { return Object.prototype.hasOwnProperty.call(data.drafts, key) ? data.drafts[key] : null; },
    async saveDraft(key, form) {
      if (!/^(article|moments|years|projects|trips)-[a-zA-Z0-9-]+$/.test(key)) throw new Error('无效工作副本标识');
      return enqueueWrite(async () => {
        if (form === null) delete data.drafts[key];
        else data.drafts[key] = { form, updatedAt: now() };
        return data.drafts[key] || null;
      });
    },
    async clearAllDrafts() {
      return enqueueWrite(async () => {
        const cleared = Object.keys(data.drafts || {}).length;
        data.drafts = {};
        return { ok: true, cleared };
      });
    },
    async exportData() { await writeChain; return JSON.parse(JSON.stringify(data)); },

    async getAdminOverview() {
      const publicArticles = data.articles.filter((a) => a.status === 'published' && isPublic(a));
      const aiReviewStats = {
        astraReady: publicArticles.filter(currentAstraReview).length,
        astraEligible: publicArticles.filter(canReview).length,
        ready: publicArticles.filter((a) => a.aiReview?.status === 'ready' && cleanText(a.aiReview?.content)).length,
        pending: publicArticles.filter((a) => !a.aiReview || a.aiReview.status === 'pending').length,
        failed: publicArticles.filter((a) => a.aiReview?.status === 'failed').length,
        totalPublic: publicArticles.length
      };
      const referencedUploads = new Set();
      const collectUploads = (item) => {
        for (const key of ['content', 'coverUrl', 'imageUrl', 'avatarUrl']) {
          const urls = String(item?.[key] || '').match(/(?:https?:\/\/[^\s"'<>()[\]]+)?\/[^\s"'<>()[\]]*uploads\/[^\s"'<>()[\]]+/g) || [];
          for (const url of urls) {
            try {
              const name = decodeURIComponent(new URL(url, 'http://local').pathname.split('/uploads/').pop());
              if (name) referencedUploads.add(name);
            } catch {
              // Ignore malformed URLs.
            }
          }
        }
      };
      [
        ...data.articles,
        ...data.albums,
        ...data.photos,
        ...data.backgroundPhotos,
        ...CONTENT_KINDS.flatMap((k) => data[k]),
        data.settings?.about
      ].forEach(collectUploads);

      return {
        badges: {
          unrepliedComments: data.comments.filter((c) => !cleanText(c.reply)).length,
          unrepliedMessages: data.messages.filter((m) => !cleanText(m.reply)).length,
          draftArticles: data.articles.filter((a) => a.status === 'draft').length,
          privateArticles: data.articles.filter((a) => a.visibility === 'private').length
        },
        totals: {
          articles: data.articles.length,
          publishedArticles: data.articles.filter((a) => a.status === 'published').length,
          recommendedArticles: data.articles.filter((a) => a.recommended).length,
          totalArticleViews: data.articles.reduce((sum, a) => sum + Number(a.viewCount || 0), 0),
          categories: data.categories.length,
          albums: data.albums.length,
          photos: data.photos.length,
          comments: data.comments.length,
          messages: data.messages.length,
          moments: data.moments.length,
          years: data.years.length,
          projects: data.projects.length,
          trips: data.trips.length,
          revisions: Object.values(data.revisions || {}).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0),
          workingDrafts: Object.keys(data.drafts || {}).length
        },
        aiReviewStats,
        timelineInsightStatus: data.annualTimelineInsight?.status || 'pending',
        timelineInsightModel: data.annualTimelineInsight?.model || '',
        timelineInsightUpdatedAt: data.annualTimelineInsight?.updatedAt || '',
        timelineTitlesStatus: data.timelineEventTitles?.status || 'pending',
        referencedUploadNames: [...referencedUploads]
      };
    },

    async isPublicUpload(filename) {
      const source = [
        ...data.articles.filter(a => a.status === 'published' && isPublic(a)),
        ...data.albums.filter(isPublic),
        ...data.photos.filter(p => data.albums.some(a => a.id === p.albumId && isPublic(a))),
        ...CONTENT_KINDS.flatMap(k => data[k].filter(isPublic)),
        { imageUrl: data.settings?.about?.avatarUrl || '' }
      ];
      return source.some(item => ['content', 'coverUrl', 'imageUrl'].some(key => {
        const urls = String(item[key] || '').match(/(?:https?:\/\/[^\s"'<>()[\]]+)?\/[^\s"'<>()[\]]*uploads\/[^\s"'<>()[\]]+/g) || [];
        return urls.some(url => { try { return decodeURIComponent(new URL(url, 'http://local').pathname.split('/uploads/').pop()) === filename; } catch { return false; } });
      }));
    },

    async getSettings() {
      data.settings = normalizeSettings(data.settings, defaultSettings());
      return data.settings;
    },

    async updateSettings(nextSettings) {
      return enqueueWrite(async () => {
        data.settings = normalizeSettings(nextSettings, data.settings);
        return data.settings;
      });
    },

    async listCategories({ withCounts = false } = {}) {
      const sorted = [...data.categories].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
      if (!withCounts) return sorted;
      return sorted.map((category) => ({
        ...category,
        articleCount: data.articles.filter((article) => article.categoryId === category.id).length
      }));
    },

    async createCategory(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const category = {
          id: id(),
          name: cleanText(input.name, '未命名分类'),
          slug: makeSlug(input.slug || input.name),
          description: cleanText(input.description),
          createdAt: timestamp,
          updatedAt: timestamp
        };
        assertUniqueSlug(data.categories, category.slug);
        data.categories.push(category);
        return category;
      });
    },

    async updateCategory(categoryId, input) {
      return enqueueWrite(async () => {
        const category = data.categories.find((item) => item.id === categoryId);
        if (!category) throw new Error('category not found');
        const nextSlug = makeSlug(input.slug || input.name || category.slug);
        assertUniqueSlug(data.categories, nextSlug, categoryId);
        Object.assign(category, {
          name: cleanText(input.name, category.name),
          slug: nextSlug,
          description: cleanText(input.description, category.description),
          updatedAt: now()
        });
        return category;
      });
    },

    async deleteCategory(categoryId) {
      return enqueueWrite(async () => {
        data.categories = data.categories.filter((item) => item.id !== categoryId);
        data.articles = data.articles.map((article) => (
          article.categoryId === categoryId ? { ...article, categoryId: '' } : article
        ));
        return { ok: true };
      });
    },

    async listArticles({ categorySlug, recommended, includeDrafts = false, search, year } = {}) {
      const normalizedSearch = cleanText(search).toLowerCase();
      return data.articles
        .filter((article) => includeDrafts || (article.status === 'published' && isPublic(article)))
        .filter((article) => {
          if (!categorySlug) return true;
          return categoryFor(article)?.slug === categorySlug;
        })
        .filter((article) => recommended === undefined || article.recommended === toBool(recommended))
        .filter((article) => {
          if (!normalizedSearch) return true;
          const letter = currentAstraReview(article);
          return [article.title, article.subtitle, article.excerpt, article.content, letter?.title, letter?.content]
            .some(value => value?.toLowerCase().includes(normalizedSearch));
        })
        .filter(article => !year || articleYear(article) === String(year))
        .map(projectArticle)
        .sort(compareArticles);
    },

    async getArticle(identifier, { includeDrafts = false } = {}) {
      const article = data.articles.find((item) => item.id === identifier || item.slug === identifier);
      if (!article || (!includeDrafts && (article.status !== 'published' || !isPublic(article)))) return null;
      return projectArticle(article);
    },

    async createArticle(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const article = {
          id: id(),
          title: cleanText(input.title, '未命名文章'),
          subtitle: cleanText(input.subtitle),
          slug: makeSlug(input.slug || input.title),
          coverUrl: cleanText(input.coverUrl),
          categoryId: cleanText(input.categoryId),
          content: String(input.content || ''),
          excerpt: cleanText(input.excerpt),
          recommended: toBool(input.recommended),
          status: input.status === 'draft' ? 'draft' : 'published',
          visibility: input.visibility === 'public' ? 'public' : 'private',
          year: input.year || '',
          viewCount: 0,
          aiReview: pendingAiReview(null, timestamp),
          createdAt: timestamp,
          updatedAt: timestamp
        };
        assertUniqueSlug(data.articles, article.slug);
        data.articles.push(article);
        return projectArticle(article);
      });
    },

    async updateArticle(articleId, input) {
      return enqueueWrite(async () => {
        const article = data.articles.find((item) => item.id === articleId);
        if (!article) throw new Error('article not found');
        const nextSlug = makeSlug(input.slug || article.slug);
        assertUniqueSlug(data.articles, nextSlug, articleId);
        const nextArticle = {
          title: cleanText(input.title, article.title),
          subtitle: cleanText(input.subtitle, article.subtitle),
          slug: nextSlug,
          coverUrl: cleanText(input.coverUrl, article.coverUrl),
          categoryId: cleanText(input.categoryId, article.categoryId),
          content: input.content === undefined ? article.content : String(input.content),
          excerpt: cleanText(input.excerpt, article.excerpt),
          recommended: input.recommended === undefined ? article.recommended : toBool(input.recommended),
          status: input.status === 'draft' ? 'draft' : 'published',
          visibility: input.visibility === undefined ? article.visibility : input.visibility === 'public' ? 'public' : 'private',
          year: input.year ?? article.year ?? ''
        };
        const history = data.revisions[articleId] || [];
        data.revisions[articleId] = [{ ...JSON.parse(JSON.stringify(article)), revisionId: id(), savedAt: now() }, ...history].slice(0, 50);
        const reviewSourceChanged = ['title', 'subtitle', 'content', 'excerpt', 'status', 'visibility']
          .some((key) => article[key] !== nextArticle[key]);
        const timestamp = now();
        Object.assign(article, {
          ...nextArticle,
          aiReview: reviewSourceChanged ? pendingAiReview(article.aiReview, timestamp) : normalizeAiReview(article.aiReview, timestamp),
          astraReview: reviewSourceChanged ? null : article.astraReview,
          updatedAt: timestamp
        });
        return projectArticle(article);
      });
    },

    async quickUpdateArticle(articleId, patch = {}) {
      return enqueueWrite(async () => {
        const article = data.articles.find((item) => item.id === articleId);
        if (!article) throw new Error('article not found');
        const nextStatus = patch.status === undefined ? article.status : (patch.status === 'draft' ? 'draft' : 'published');
        const nextVisibility = patch.visibility === undefined ? article.visibility : (patch.visibility === 'public' ? 'public' : 'private');
        const nextRecommended = patch.recommended === undefined ? article.recommended : toBool(patch.recommended);
        const visibilityChanged = nextStatus !== article.status || nextVisibility !== article.visibility;
        const timestamp = now();
        Object.assign(article, {
          status: nextStatus,
          visibility: nextVisibility,
          recommended: nextRecommended,
          aiReview: visibilityChanged ? pendingAiReview(article.aiReview, timestamp) : normalizeAiReview(article.aiReview, timestamp),
          astraReview: visibilityChanged ? null : article.astraReview,
          updatedAt: timestamp
        });
        return projectArticle(article);
      });
    },

    async saveAstraReview(articleId, review) {
      return enqueueWrite(() => {
        const article = data.articles.find((item) => item.id === articleId);
        if (!canReview(article) || review.sourceHash !== astraHash(article)) return false;
        if (review.status === 'failed') {
          if (currentAstraReview(article)) return false;
          article.astraReview = { status: 'failed', sourceHash: review.sourceHash, updatedAt: now() };
        } else {
          if (!currentAstraReview({ ...article, astraReview: review })) return false;
          article.astraReview = { ...review };
        }
        return true;
      });
    },

    async setArticleAiReview(articleId, input, expectedSourceHash) {
      return enqueueWrite(async () => {
        const article = data.articles.find((item) => item.id === articleId);
        // Check and commit in the same write operation, including after a
        // slow response, an edit, a visibility change or deletion.
        if (expectedSourceHash && (!article || !isPublic(article) || article.status !== 'published'
            || getArticleReviewSourceHash(article) !== expectedSourceHash)) return null;
        if (!article) throw new Error('article not found');
        const timestamp = now();
        const current = normalizeAiReview(article.aiReview, timestamp);
        article.aiReview = {
          ...current,
          status: ['pending', 'ready', 'failed'].includes(input.status) ? input.status : current.status,
          content: input.content === undefined ? current.content : cleanText(input.content),
          sourceHash: input.sourceHash === undefined ? current.sourceHash : cleanText(input.sourceHash),
          model: input.model === undefined ? current.model : cleanText(input.model),
          formatVersion: input.formatVersion === undefined ? current.formatVersion : cleanText(input.formatVersion),
          error: input.error === undefined ? current.error : cleanText(input.error).slice(0, 500),
          updatedAt: input.status === 'ready' || !current.content
            ? cleanText(input.updatedAt, timestamp) : current.updatedAt
        };
        return projectArticle(article);
      });
    },

    async getAnnualTimelineInsight() {
      data.annualTimelineInsight = normalizeAnnualTimelineInsight(data.annualTimelineInsight);
      return data.annualTimelineInsight;
    },

    async setAnnualTimelineInsight(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const current = normalizeAnnualTimelineInsight(data.annualTimelineInsight, timestamp);
        data.annualTimelineInsight = {
          ...current,
          status: ['pending', 'ready', 'failed'].includes(input.status) ? input.status : current.status,
          overall: input.overall === undefined ? current.overall : cleanText(input.overall),
          personalEvaluation: input.personalEvaluation === undefined ? current.personalEvaluation : cleanText(input.personalEvaluation),
          strengths: input.strengths === undefined ? current.strengths : normalizeAnnualTimelineInsight({ strengths: input.strengths }, timestamp).strengths,
          weaknesses: input.weaknesses === undefined ? current.weaknesses : normalizeAnnualTimelineInsight({ weaknesses: input.weaknesses }, timestamp).weaknesses,
          suggestions: input.suggestions === undefined ? current.suggestions : normalizeAnnualTimelineInsight({ suggestions: input.suggestions }, timestamp).suggestions,
          sourceHash: input.sourceHash === undefined ? current.sourceHash : cleanText(input.sourceHash),
          model: input.model === undefined ? current.model : cleanText(input.model),
          formatVersion: input.formatVersion === undefined ? current.formatVersion : cleanText(input.formatVersion),
          error: input.error === undefined ? current.error : cleanText(input.error).slice(0, 500),
          updatedAt: cleanText(input.updatedAt, timestamp)
        };
        return data.annualTimelineInsight;
      });
    },

    async getTimelineEventTitles() {
      data.timelineEventTitles = normalizeTimelineEventTitles(data.timelineEventTitles);
      return data.timelineEventTitles;
    },

    async setTimelineEventTitles(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const current = normalizeTimelineEventTitles(data.timelineEventTitles, timestamp);
        data.timelineEventTitles = {
          ...current,
          status: ['pending', 'ready', 'failed'].includes(input.status) ? input.status : current.status,
          titles: input.titles === undefined ? current.titles : normalizeTimelineEventTitles({ titles: input.titles }, timestamp).titles,
          sourceHash: input.sourceHash === undefined ? current.sourceHash : cleanText(input.sourceHash),
          model: input.model === undefined ? current.model : cleanText(input.model),
          formatVersion: input.formatVersion === undefined ? current.formatVersion : cleanText(input.formatVersion),
          error: input.error === undefined ? current.error : cleanText(input.error).slice(0, 500),
          updatedAt: cleanText(input.updatedAt, timestamp)
        };
        data.timelineEventTitles = normalizeTimelineEventTitles(data.timelineEventTitles, timestamp);
        return data.timelineEventTitles;
      });
    },

    async incrementArticleView(articleId) {
      return enqueueWrite(async () => {
        const article = data.articles.find((item) => item.id === articleId);
        if (!article || article.status !== 'published' || !isPublic(article)) return null;
        article.viewCount = Number(article.viewCount || 0) + 1;
        return projectArticle(article);
      });
    },

    async deleteArticle(articleId) {
      return enqueueWrite(async () => {
        data.articles = data.articles.filter((item) => item.id !== articleId);
        data.comments = data.comments.filter((item) => item.articleId !== articleId);
        return { ok: true };
      });
    },

    async createAlbum(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const album = {
          id: id(),
          title: cleanText(input.title, '未命名相簿'),
          folder: makeSlug(input.folder || input.title),
          description: cleanText(input.description),
          coverUrl: cleanText(input.coverUrl),
          visibility: input.visibility === 'public' ? 'public' : 'private',
          createdAt: timestamp,
          updatedAt: timestamp
        };
        data.albums.push(album);
        return album;
      });
    },

    async updateAlbum(albumId, input) {
      return enqueueWrite(async () => {
        const album = data.albums.find((item) => item.id === albumId);
        if (!album) throw new Error('album not found');
        Object.assign(album, {
          title: cleanText(input.title, album.title),
          folder: makeSlug(input.folder || album.folder),
          description: cleanText(input.description, album.description),
          coverUrl: cleanText(input.coverUrl, album.coverUrl),
          visibility: input.visibility === undefined ? album.visibility : input.visibility === 'public' ? 'public' : 'private',
          updatedAt: now()
        });
        return album;
      });
    },

    async deleteAlbum(albumId) {
      return enqueueWrite(async () => {
        data.albums = data.albums.filter((item) => item.id !== albumId);
        data.photos = data.photos.filter((item) => item.albumId !== albumId);
        return { ok: true };
      });
    },

    async createPhoto(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const photo = {
          id: id(),
          albumId: cleanText(input.albumId),
          title: cleanText(input.title, '未命名照片'),
          caption: cleanText(input.caption),
          imageUrl: cleanText(input.imageUrl),
          shotAt: dateOnly(input.shotAt),
          createdAt: timestamp,
          updatedAt: timestamp
        };
        data.photos.push(photo);
        return photo;
      });
    },

    async updatePhoto(photoId, input) {
      return enqueueWrite(async () => {
        const photo = data.photos.find((item) => item.id === photoId);
        if (!photo) throw new Error('photo not found');
        Object.assign(photo, {
          albumId: cleanText(input.albumId, photo.albumId),
          title: cleanText(input.title, photo.title),
          caption: cleanText(input.caption, photo.caption),
          imageUrl: cleanText(input.imageUrl, photo.imageUrl),
          shotAt: input.shotAt ? dateOnly(input.shotAt) : photo.shotAt,
          updatedAt: now()
        });
        return photo;
      });
    },

    async deletePhoto(photoId) {
      return enqueueWrite(async () => {
        data.photos = data.photos.filter((item) => item.id !== photoId);
        return { ok: true };
      });
    },

    async listBackgroundPhotos() {
      return sortBackgroundPhotos(data.backgroundPhotos);
    },

    async createBackgroundPhoto(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const imageUrl = cleanText(input.imageUrl);
        if (!imageUrl) throw new Error('background photo imageUrl required');
        const photo = {
          id: id(),
          title: cleanText(input.title, '未命名背景'),
          imageUrl,
          position: toPosition(input.position, data.backgroundPhotos.length * 10),
          createdAt: timestamp,
          updatedAt: timestamp
        };
        data.backgroundPhotos.push(photo);
        return photo;
      });
    },

    async updateBackgroundPhoto(photoId, input) {
      return enqueueWrite(async () => {
        const photo = data.backgroundPhotos.find((item) => item.id === photoId);
        if (!photo) throw new Error('background photo not found');
        const imageUrl = input.imageUrl === undefined ? photo.imageUrl : cleanText(input.imageUrl);
        if (!imageUrl) throw new Error('background photo imageUrl required');
        Object.assign(photo, {
          title: input.title === undefined ? photo.title : cleanText(input.title, photo.title),
          imageUrl,
          position: input.position === undefined ? photo.position : toPosition(input.position, photo.position),
          updatedAt: now()
        });
        return photo;
      });
    },

    async deleteBackgroundPhoto(photoId) {
      return enqueueWrite(async () => {
        data.backgroundPhotos = data.backgroundPhotos.filter((item) => item.id !== photoId);
        return { ok: true };
      });
    },

    async listAlbums({ mode = 'folder', includePrivate = false } = {}) {
      const albums = data.albums.filter(album => includePrivate || isPublic(album));
      const photos = data.photos.filter(photo => albums.some(album => album.id === photo.albumId));
      if (mode === 'date') {
        const grouped = new Map();
        for (const photo of photos) {
          const key = dateOnly(photo.shotAt || photo.createdAt);
          grouped.set(key, [...(grouped.get(key) || []), photo]);
        }
        return [...grouped.entries()]
          .map(([date, photos]) => ({ date, photos: photos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) }))
          .sort((a, b) => new Date(b.date) - new Date(a.date));
      }

      return albums
        .map((album) => ({
          ...album,
          photos: photos
            .filter((photo) => photo.albumId === album.id)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        }))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    },

    async createComment(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const comment = {
          id: id(),
          articleId: cleanText(input.articleId),
          author: cleanText(input.author).slice(0, 40) || '匿名访客',
          content: cleanText(input.content).slice(0, 1000),
          reply: '',
          createdAt: timestamp,
          updatedAt: timestamp
        };
        data.comments.push(comment);
        return comment;
      });
    },

    async listComments({ articleId } = {}) {
      return data.comments
        .filter((comment) => !articleId || comment.articleId === articleId)
        .map((comment) => ({
          ...comment,
          articleTitle: data.articles.find((article) => article.id === comment.articleId)?.title || '已删除文章'
        }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    async replyComment(commentId, reply) {
      return enqueueWrite(async () => {
        const comment = data.comments.find((item) => item.id === commentId);
        if (!comment) throw new Error('comment not found');
        comment.reply = cleanText(reply).slice(0, 1000);
        comment.updatedAt = now();
        return comment;
      });
    },

    async deleteComment(commentId) {
      return enqueueWrite(async () => {
        data.comments = data.comments.filter((item) => item.id !== commentId);
        return { ok: true };
      });
    },

    async createMessage(input) {
      return enqueueWrite(async () => {
        const timestamp = now();
        const message = {
          id: id(),
          author: cleanText(input.author).slice(0, 40) || '匿名访客',
          content: cleanText(input.content).slice(0, 1000),
          reply: '',
          createdAt: timestamp,
          updatedAt: timestamp
        };
        data.messages.push(message);
        return message;
      });
    },

    async listMessages() {
      return [...data.messages].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    async replyMessage(messageId, reply) {
      return enqueueWrite(async () => {
        const message = data.messages.find((item) => item.id === messageId);
        if (!message) throw new Error('message not found');
        message.reply = cleanText(reply).slice(0, 1000);
        message.updatedAt = now();
        return message;
      });
    },

    async deleteMessage(messageId) {
      return enqueueWrite(async () => {
        data.messages = data.messages.filter((item) => item.id !== messageId);
        return { ok: true };
      });
    },

    async recordVisit(input) {
      return (await api.recordVisits([input]))[0];
    },

    async recordVisits(inputs) {
      return enqueueWrite(() => {
        const visits = inputs.map(createVisit);
        data.visits.push(...visits);
        if (data.visits.length > MAX_VISITS) {
          data.visits = data.visits.slice(-MAX_VISITS);
        }
        return visits;
      });
    },

    async getAnalytics() {
      const today = now().slice(0, 10);
      const uniqueIps = new Set(data.visits.map((visit) => visit.ip));
      const countBy = (key) => data.visits.reduce((acc, visit) => {
        const value = key === 'province' ? displayProvince(visit) : (visit[key] || '未知');
        acc[value] = (acc[value] || 0) + 1;
        return acc;
      }, {});
      const requestTrend = Array.from({ length: 7 }, (_item, index) => {
        const date = new Date();
        date.setUTCDate(date.getUTCDate() - (6 - index));
        const key = date.toISOString().slice(0, 10);
        return {
          date: key,
          count: data.visits.filter((visit) => visit.createdAt.startsWith(key)).length
        };
      });
      const topPaths = Object.entries(countBy('path'))
        .map(([pathName, count]) => ({ path: pathName, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);
      const provinceStats = Object.entries(countBy('province'))
        .map(([province, count]) => ({ province, count }))
        .sort((a, b) => b.count - a.count);

      return {
        totalRequests: data.visits.length,
        uniqueVisitors: uniqueIps.size,
        todayRequests: data.visits.filter((visit) => visit.createdAt.startsWith(today)).length,
        articleCount: data.articles.length,
        albumCount: data.albums.length,
        photoCount: data.photos.length,
        commentCount: data.comments.length,
        messageCount: data.messages.length,
        requestTrend,
        topPaths,
        provinceStats,
        recentVisits: [...data.visits]
          .reverse()
          .slice(0, 50)
          .map((visit) => ({
            ...visit,
            country: displayCountry(visit),
            province: displayProvince(visit)
          }))
      };
    }
  };

  return api;
}
