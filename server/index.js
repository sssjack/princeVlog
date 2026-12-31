import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { mkdir, readdir, stat } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { createAdminAuth, hashPassword } from './auth.js';
import { getAiConfig, isAiConfigured } from './aiConfig.js';
import { publicArticleReview } from './aiReview.js';
import { ASTRA_MODEL, canReview, createAstraQueue, currentAstraReview } from './astraReview.js';
import { loadEnvFile } from './env.js';
import { normalizeIp } from './geo.js';
import { answerProfileQuestion } from './profileChat.js';
import { createStore } from './store.js';
import { installLibraryRoutes } from './library.js';
import { articleYear } from './content.js';
import { createAnnualTimeline } from './timeline.js';
import { createAnnualTimelineInsightQueue, needsAnnualTimelineInsight } from './timelineInsight.js';
import { createTimelineTitleQueue, needsTimelineEventTitles } from './timelineTitles.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const COOKIE_NAME = 'pv_admin_session';

loadEnvFile(path.join(projectRoot, '.env'));

function normalizeBasePath(input) {
  const value = String(input || '/princevlog').trim();
  if (!value || value === '/') return '';
  return `/${value.replace(/^\/+|\/+$/g, '')}`;
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function text(value, fallback = '') {
  return String(value ?? fallback).trim();
}

function toBool(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function publicAstraReview(article) {
  const review = currentAstraReview(article);
  if (!review) return null;
  const { title, quote, content, model, updatedAt } = review;
  return { title, quote, content, model, updatedAt };
}

function readingMinutes(article) {
  const text = String(article.content || '').replace(/!\[[^\]]*\]\([^)]*\)|\s/g, '');
  return Math.max(1, Math.ceil(text.length / 450));
}

function publicArticleSummary(article) {
  const review = currentAstraReview(article);
  return {
    id: article.id,
    astraTitle: review?.title || '',
    astraQuote: review?.quote || '',
    year: articleYear(article),
    readingMinutes: readingMinutes(article),
    isTeaser: article.content?.length < 100 && /敬请期待|未完待续/.test(article.content),
    title: article.title,
    subtitle: article.subtitle,
    slug: article.slug,
    coverUrl: article.coverUrl,
    categoryId: article.categoryId,
    categoryName: article.categoryName,
    categorySlug: article.categorySlug,
    excerpt: article.excerpt,
    recommended: article.recommended,
    status: article.status,
    viewCount: article.viewCount,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt
  };
}

async function buildAuth() {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH
    || await hashPassword(process.env.ADMIN_PASSWORD || 'change-me-dev-password', process.env.ADMIN_PASSWORD_SALT || 'princevlog-admin');

  return createAdminAuth({
    adminUser: process.env.ADMIN_USER || 'root',
    passwordHash,
    sessionSecret: process.env.SESSION_SECRET || 'princevlog-session-secret'
  });
}

function createUpload(uploadDir) {
  const storage = multer.diskStorage({
    destination: async (_req, _file, cb) => {
      try {
        await mkdir(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (error) {
        cb(error);
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  });

  return multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      cb(null, /^image\//.test(file.mimetype));
    }
  });
}

function requireAdmin(auth) {
  return (req, res, next) => {
    const session = auth.verifySession(req.cookies?.[COOKIE_NAME]);
    if (!session) {
      res.status(401).json({ error: '请先登录后台' });
      return;
    }
    req.admin = session;
    next();
  };
}

function visitMiddleware(store, basePath) {
  // A single navigation can issue several requests. Merge just the analytics
  // writes, never delay a visitor message, an article save or a new draft.
  let buffer = [];
  let pending = Promise.resolve();
  let timer;
  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!buffer.length) return pending;
    const batch = buffer;
    buffer = [];
    // The store serializes writes, so the latest completion includes all earlier batches.
    pending = store.recordVisits(batch).then(
      () => undefined,
      () => console.error('Cannot save visit statistics')
    );
    return pending;
  }
  function record(req, res, next) {
    const startedPath = (req.originalUrl || req.url).split('?')[0];
    const shouldRecord = startedPath.startsWith(basePath + '/')
      && !startedPath.startsWith(basePath + '/assets/')
      && !startedPath.startsWith(basePath + '/uploads/')
      && !startedPath.startsWith(basePath + '/api/admin/')
      && startedPath !== basePath + '/admin';

    if (!shouldRecord) return next();
    res.once('finish', () => {
      if (res.locals.skipVisit) return;
      const ip = normalizeIp(req.headers['x-forwarded-for'] || req.ip || req.socket?.remoteAddress);
      buffer.push({
        ip,
        createdAt: new Date().toISOString(),
        path: startedPath,
        method: req.method,
        statusCode: res.statusCode,
        userAgent: req.headers['user-agent'] || ''
      });
      if (buffer.length >= 64) flush();
      else if (!timer) timer = setTimeout(flush, 300);
    });

    next();
  }
  return { record, flush };
}

function createPublicRateLimit({ windowMs = 60_000, max = 8 } = {}) {
  const buckets = new Map();
  return (req, res, next) => {
    const key = normalizeIp(req.headers['x-forwarded-for'] || req.ip || req.socket?.remoteAddress) || 'anonymous';
    const timestamp = Date.now();
    const bucket = (buckets.get(key) || []).filter((item) => timestamp - item < windowMs);
    if (bucket.length >= max) {
      res.status(429).json({ error: '提问太快了，稍等一下再继续。' });
      return;
    }
    bucket.push(timestamp);
    buckets.set(key, bucket);
    next();
  };
}

function articlePayload(body) {
  return {
    title: text(body.title),
    subtitle: text(body.subtitle),
    slug: text(body.slug),
    coverUrl: text(body.coverUrl),
    categoryId: text(body.categoryId),
    content: String(body.content || ''),
    excerpt: text(body.excerpt),
    recommended: toBool(body.recommended),
    visibility: body.visibility,
    year: body.year,
    status: body.status === 'draft' ? 'draft' : 'published'
  };
}

function backgroundPhotoPayload(body) {
  return {
    title: text(body.title),
    imageUrl: text(body.imageUrl),
    position: Number(body.position || 0)
  };
}

export async function createApp() {
  const app = express();
  const basePath = normalizeBasePath(process.env.BASE_PATH);
  const dataDir = process.env.DATA_DIR || path.join(projectRoot, 'data');
  const uploadDir = process.env.UPLOAD_DIR || path.join(dataDir, 'uploads');
  const distDir = path.join(projectRoot, 'dist');
  const store = createStore(process.env.DB_PATH || path.join(dataDir, 'data.json'), { seedDemo: true });
  await store.init();
  const astra = createAstraQueue({ store });
  const annualTimelineInsightQueue = createAnnualTimelineInsightQueue({ store });
  const timelineTitleQueue = createTimelineTitleQueue({ store });
  await mkdir(uploadDir, { recursive: true });
  const auth = await buildAuth();
  const upload = createUpload(uploadDir);
  const adminOnly = requireAdmin(auth);
  const publicAiLimit = createPublicRateLimit({ max: 8 });

  app.set('trust proxy', true);
  app.use(compression());
  app.use(`${basePath}/api/public`, cors({ origin: '*' }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  const visits = visitMiddleware(store, basePath);
  app.use(visits.record);
  app.locals.flushVisits = visits.flush;

  const router = express.Router();
  router.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  installLibraryRoutes(router, { store, adminOnly, asyncHandler, uploadDir, summary: publicArticleSummary, flushVisits: visits.flush });

  router.get('/api/public/bootstrap', asyncHandler(async (_req, res) => {
    const [settings, categories, recommendedArticles, latestArticles, albums, messages, backgroundPhotos] = await Promise.all([
      store.getSettings(),
      store.listCategories(),
      store.listArticles({ recommended: true }),
      store.listArticles({}),
      store.listAlbums({ mode: 'folder' }),
      store.listMessages(),
      store.listBackgroundPhotos()
    ]);

    res.json({
      settings,
      articleCount: latestArticles.length,
      aiAvailable: isAiConfigured() && latestArticles.length > 0,
      categories: categories.filter(category => latestArticles.some(article => article.categoryId === category.id)),
      recommendedArticles: recommendedArticles.slice(0, 6).map(publicArticleSummary),
      latestArticles: latestArticles.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8).map(publicArticleSummary),
      albums: albums.slice(0, 4),
      messages: settings?.features?.guestbook === false ? [] : messages.slice(0, 8),
      backgroundPhotos
    });
  }));

  router.get('/api/public/background-photos', asyncHandler(async (_req, res) => {
    res.json({ backgroundPhotos: await store.listBackgroundPhotos() });
  }));

  router.get('/api/public/timeline', asyncHandler(async (_req, res) => {
    const articles = await store.listArticles({});
    const insight = await store.getAnnualTimelineInsight();
    const timelineTitles = await store.getTimelineEventTitles();
    const staleInsight = needsAnnualTimelineInsight(articles, insight);
    const staleTitles = needsTimelineEventTitles(articles, timelineTitles);
    const timeline = createAnnualTimeline(articles, { titleOverrides: staleTitles ? {} : timelineTitles.titles });
    const canReview = timeline.totalEvents > 0 && isAiConfigured();
    if (staleInsight && canReview) {
      annualTimelineInsightQueue.enqueueInsight();
    }
    if (staleTitles && canReview) {
      timelineTitleQueue.enqueueTitles();
    }
    res.json({
      timeline,
      insight: staleInsight ? { status: canReview ? 'pending' : 'unavailable' } : insight,
      timelineTitles: {
        status: timelineTitles.status,
        updatedAt: timelineTitles.updatedAt
      }
    });
  }));

  router.get('/api/public/articles', asyncHandler(async (req, res) => {
    const articles = await store.listArticles({
      categorySlug: req.query.category,
      recommended: req.query.recommended,
      search: req.query.search,
      year: req.query.year
    });
    const allArticles = await store.listArticles();
    res.json({ articles: articles.map(publicArticleSummary), years: [...new Set(allArticles.map(articleYear))].filter(Boolean).sort().reverse(), categories: (await store.listCategories()).filter(category => allArticles.some(article => article.categoryId === category.id)) });
  }));

  router.get('/api/public/articles/:identifier', asyncHandler(async (req, res) => {
    const article = await store.getArticle(req.params.identifier);
    if (!article) {
      res.status(404).json({ error: '文章不存在' });
      return;
    }
    if (req.query.fields === 'review') {
      res.locals.skipVisit = true;
      return res.json({
        review: publicAstraReview(article), busy: astra.isBusy(article.id), updatedAt: article.updatedAt
      });
    }
    if (!await store.incrementArticleView(article.id)) return res.status(404).json({ error: '文章不存在' });
    const settings = await store.getSettings();
    const comments = settings?.features?.comments === false ? [] : await store.listComments({ articleId: article.id });
    const trips = (await store.listEntries('trips')).filter(t => t.articleIds.includes(article.id));
    const articles = await store.listArticles();
    const index = articles.findIndex(a => a.id === article.id);
    if (index === -1) return res.status(404).json({ error: '文章不存在' });
    const detail = articles[index];
    const astraReview = currentAstraReview(detail);
    // Group by the year of the original essay, independent of publish order.
    const annual = astraReview ? articles.filter(item =>
      /年终|年度|这一年|year-review/.test(`${item.title} ${item.slug}`) && currentAstraReview(item)
    ).sort((a, b) => Number(articleYear(a)) - Number(articleYear(b))) : [];
    const position = annual.findIndex(item => item.id === article.id);
    const letterNeighbors = position < 0 ? [] : [annual[position - 1], annual[position + 1]]
      .filter(Boolean).map(item => ({
        slug: item.slug, year: articleYear(item), title: item.astraReview.title,
      }));
    res.json({ article: {
      ...detail,
      readingMinutes: readingMinutes(detail),
      aiReview: publicArticleReview(detail),
      astraReview: publicAstraReview(detail),
      letterPending: !astraReview && astra.isBusy(detail.id)
    }, comments, trips, letterNeighbors,
      previous: index > 0 ? publicArticleSummary(articles[index - 1]) : null,
      next: index < articles.length - 1 ? publicArticleSummary(articles[index + 1]) : null });
  }));

  router.post('/api/public/articles/:identifier/comments', asyncHandler(async (req, res) => {
    const settings = await store.getSettings();
    if (settings?.features?.comments === false) {
      res.status(403).json({ error: '馆主暂时关闭了文章评论功能' });
      return;
    }
    const article = await store.getArticle(req.params.identifier);
    if (!article) {
      res.status(404).json({ error: '文章不存在' });
      return;
    }
    if (!text(req.body.content)) {
      res.status(400).json({ error: '评论内容不能为空' });
      return;
    }
    const comment = await store.createComment({
      articleId: article.id,
      author: req.body.author,
      content: req.body.content
    });
    res.status(201).json({ comment });
  }));

  router.post('/api/public/profile-chat', publicAiLimit, asyncHandler(async (req, res) => {
    const settings = await store.getSettings();
    if (settings?.features?.aiChat === false) {
      return res.status(403).json({ error: '馆主暂时关闭了文章问答。' });
    }
    const question = text(req.body.question).slice(0, 500);
    if (!question) {
      res.status(400).json({ error: '问题不能为空' });
      return;
    }
    const articles = await store.listArticles({});
    const result = await answerProfileQuestion(question, articles);
    res.json(result);
  }));

  router.get('/api/public/albums', asyncHandler(async (req, res) => {
    const albums = await store.listAlbums({ mode: req.query.mode === 'date' ? 'date' : 'folder' });
    res.json({ albums });
  }));

  router.get('/api/public/messages', asyncHandler(async (_req, res) => {
    const settings = await store.getSettings();
    res.json({ messages: settings?.features?.guestbook === false ? [] : await store.listMessages() });
  }));

  router.post('/api/public/messages', asyncHandler(async (req, res) => {
    const settings = await store.getSettings();
    if (settings?.features?.guestbook === false) {
      res.status(403).json({ error: '馆主暂时关闭了留言板功能' });
      return;
    }
    if (!text(req.body.content)) {
      res.status(400).json({ error: '留言内容不能为空' });
      return;
    }
    const message = await store.createMessage({ author: req.body.author, content: req.body.content });
    res.status(201).json({ message });
  }));

  router.post('/api/admin/login', asyncHandler(async (req, res) => {
    const result = await auth.login(text(req.body.username), String(req.body.password || ''));
    if (!result.ok) {
      res.status(401).json({ error: result.message });
      return;
    }
    res.cookie(COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 1000 * 60 * 60 * 12,
      path: basePath || '/'
    });
    res.json({ user: { username: result.username } });
  }));

  router.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: basePath || '/' });
    res.json({ ok: true });
  });

  router.get('/api/admin/me', adminOnly, (req, res) => {
    res.json({ user: { username: req.admin.username } });
  });

  router.get('/api/admin/settings', adminOnly, asyncHandler(async (_req, res) => {
    res.json({ settings: await store.getSettings() });
  }));

  router.put('/api/admin/settings', adminOnly, asyncHandler(async (req, res) => {
    const settings = await store.updateSettings(req.body);
    res.json({ settings });
  }));

  router.get('/api/admin/background-photos', adminOnly, asyncHandler(async (_req, res) => {
    res.json({ backgroundPhotos: await store.listBackgroundPhotos() });
  }));

  router.post('/api/admin/background-photos', adminOnly, asyncHandler(async (req, res) => {
    res.status(201).json({ backgroundPhoto: await store.createBackgroundPhoto(backgroundPhotoPayload(req.body)) });
  }));

  router.put('/api/admin/background-photos/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json({ backgroundPhoto: await store.updateBackgroundPhoto(req.params.id, backgroundPhotoPayload(req.body)) });
  }));

  router.delete('/api/admin/background-photos/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteBackgroundPhoto(req.params.id));
  }));

  router.get('/api/admin/categories', adminOnly, asyncHandler(async (_req, res) => {
    res.json({ categories: await store.listCategories({ withCounts: true }) });
  }));

  router.post('/api/admin/categories', adminOnly, asyncHandler(async (req, res) => {
    res.status(201).json({ category: await store.createCategory(req.body) });
  }));

  router.put('/api/admin/categories/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json({ category: await store.updateCategory(req.params.id, req.body) });
  }));

  router.delete('/api/admin/categories/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteCategory(req.params.id));
  }));

  router.get('/api/admin/articles', adminOnly, asyncHandler(async (req, res) => {
    const articles = await store.listArticles({ includeDrafts: true, search: req.query.search });
    if (req.query.fields === 'reviews') {
      res.locals.skipVisit = true;
      return res.json({ articles: articles.map(article => ({
        id: article.id,
        reviewing: astra.isBusy(article.id),
        status: currentAstraReview(article) ? 'ready' : article.astraReview?.status === 'failed' ? 'failed' : null,
        updatedAt: article.astraReview?.updatedAt
      })) });
    }
    res.json({ articles: articles.map(article => ({ ...article, reviewing: astra.isBusy(article.id) })) });
  }));

  router.post('/api/admin/articles', adminOnly, asyncHandler(async (req, res) => {
    const article = await store.createArticle(articlePayload(req.body));
    astra.enqueue(article);
    res.status(201).json({ article });
  }));

  router.put('/api/admin/articles/:id', adminOnly, asyncHandler(async (req, res) => {
    const article = await store.updateArticle(req.params.id, articlePayload(req.body));
    astra.enqueue(article);
    res.json({ article });
  }));

  router.patch('/api/admin/articles/:id/quick', adminOnly, asyncHandler(async (req, res) => {
    const article = await store.quickUpdateArticle(req.params.id, req.body || {});
    astra.enqueue(article);
    res.json({ article });
  }));

  // Older dashboards can still request a review. Both routes write to the
  // separate Astra field, never to the archived critique.
  router.post(['/api/admin/articles/:id/astra-review', '/api/admin/articles/:id/ai-review'], adminOnly, asyncHandler(async (req, res) => {
    if (!astra.enabled) return res.status(400).json({ error: 'Astra 评价尚未启用' });
    const article = await store.getArticle(req.params.id, { includeDrafts: true });
    if (!article) return res.status(404).json({ error: '文章不存在' });
    if (!canReview(article)) return res.status(400).json({ error: '仅公开发布且有正文的文章可生成评价' });
    res.json({ ok: true, queued: astra.enqueue(article, { force: true }) });
  }));

  router.post(['/api/admin/articles/astra-reviews/backfill', '/api/admin/articles/ai-reviews/backfill'], adminOnly, asyncHandler(async (_req, res) => {
    res.json(await astra.backfill());
  }));

  router.post('/api/admin/ai/refresh-timeline', adminOnly, asyncHandler(async (_req, res) => {
    if (!isAiConfigured()) {
      res.status(400).json({ error: '尚未配置 AI 模型密钥（APIYI_LLM_API_KEY）' });
      return;
    }
    await store.setAnnualTimelineInsight({ status: 'pending', sourceHash: '', error: '' });
    await store.setTimelineEventTitles({ status: 'pending', sourceHash: '', error: '' });
    const insightQueued = annualTimelineInsightQueue.enqueueInsight();
    const titlesQueued = timelineTitleQueue.enqueueTitles();
    res.json({ ok: true, insightQueued, titlesQueued });
  }));

  router.get('/api/admin/overview', adminOnly, asyncHandler(async (_req, res) => {
    const dbPath = process.env.DB_PATH || path.join(dataDir, 'data.json');
    await visits.flush();
    const overview = await store.getAdminOverview();
    let dbSizeBytes = 0;
    try {
      dbSizeBytes = (await stat(dbPath)).size;
    } catch {
      dbSizeBytes = 0;
    }
    let uploadFiles = [];
    let uploadBytes = 0;
    try {
      const entries = await readdir(uploadDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        uploadFiles.push(entry.name);
        try {
          uploadBytes += (await stat(path.join(uploadDir, entry.name))).size;
        } catch {
          // Ignore disappeared file.
        }
      }
    } catch {
      uploadFiles = [];
    }
    const referencedSet = new Set(overview.referencedUploadNames || []);
    const orphanUploadCount = uploadFiles.filter((name) => !referencedSet.has(name)).length;
    let ai = { configured: false, model: '', apiHost: '' };
    if (isAiConfigured()) {
      try {
        const cfg = getAiConfig();
        ai = { configured: true, model: cfg.model, astraEnabled: astra.enabled, reviewModel: ASTRA_MODEL, apiHost: new URL(cfg.apiUrl).host };
      } catch {
        ai = { configured: false, model: '', apiHost: '' };
      }
    }
    const { referencedUploadNames: _omit, ...rest } = overview;
    res.json({
      overview: {
        ...rest,
        ai,
        storage: {
          dbSizeBytes,
          uploadCount: uploadFiles.length,
          uploadBytes,
          orphanUploadCount
        }
      }
    });
  }));

  router.delete('/api/admin/drafts', adminOnly, asyncHandler(async (_req, res) => {
    res.json(await store.clearAllDrafts());
  }));

  router.get('/api/admin/export-json', adminOnly, asyncHandler(async (_req, res) => {
    const snapshot = await store.exportData();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="princevlog-data-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(JSON.stringify(snapshot, null, 2));
  }));

  router.delete('/api/admin/articles/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteArticle(req.params.id));
  }));

  router.get('/api/admin/albums', adminOnly, asyncHandler(async (req, res) => {
    res.json({ albums: await store.listAlbums({ mode: req.query.mode === 'date' ? 'date' : 'folder', includePrivate: true }) });
  }));

  router.post('/api/admin/albums', adminOnly, asyncHandler(async (req, res) => {
    res.status(201).json({ album: await store.createAlbum(req.body) });
  }));

  router.put('/api/admin/albums/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json({ album: await store.updateAlbum(req.params.id, req.body) });
  }));

  router.delete('/api/admin/albums/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteAlbum(req.params.id));
  }));

  router.post('/api/admin/photos', adminOnly, asyncHandler(async (req, res) => {
    res.status(201).json({ photo: await store.createPhoto(req.body) });
  }));

  router.put('/api/admin/photos/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json({ photo: await store.updatePhoto(req.params.id, req.body) });
  }));

  router.delete('/api/admin/photos/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deletePhoto(req.params.id));
  }));

  router.get('/api/admin/comments', adminOnly, asyncHandler(async (_req, res) => {
    res.json({ comments: await store.listComments() });
  }));

  router.put('/api/admin/comments/:id/reply', adminOnly, asyncHandler(async (req, res) => {
    res.json({ comment: await store.replyComment(req.params.id, req.body.reply) });
  }));

  router.delete('/api/admin/comments/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteComment(req.params.id));
  }));

  router.get('/api/admin/messages', adminOnly, asyncHandler(async (_req, res) => {
    res.json({ messages: await store.listMessages() });
  }));

  router.put('/api/admin/messages/:id/reply', adminOnly, asyncHandler(async (req, res) => {
    res.json({ message: await store.replyMessage(req.params.id, req.body.reply) });
  }));

  router.delete('/api/admin/messages/:id', adminOnly, asyncHandler(async (req, res) => {
    res.json(await store.deleteMessage(req.params.id));
  }));

  router.get('/api/admin/analytics', adminOnly, asyncHandler(async (_req, res) => {
    await visits.flush();
    res.json({ analytics: await store.getAnalytics() });
  }));

  router.post('/api/admin/uploads', adminOnly, upload.single('file'), (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: '请选择图片文件' });
      return;
    }
    res.status(201).json({ url: `${basePath}/uploads/${req.file.filename}` });
  });

  app.use(basePath, router);
  app.use(`${basePath}/uploads`, asyncHandler(async (req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const filename = decodeURIComponent(req.path).replace(/^\//, '');
    if (!auth.verifySession(req.cookies?.[COOKIE_NAME]) && !await store.isPublicUpload(filename)) {
      return res.status(404).end();
    }
    next();
  }), express.static(uploadDir, { cacheControl: false }));
  app.use(`${basePath}/assets`, express.static(path.join(distDir, 'assets'), { maxAge: '1y', immutable: true }));

  const sendIndex = (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  };

  app.get('/', (_req, res) => res.redirect(`${basePath}/`));
  app.get(basePath, sendIndex);
  app.get(`${basePath}/*`, sendIndex);

  app.use((error, _req, res, _next) => {
    console.error('Request failed', _req.method, _req.path, error.code || error.name);
    if (res.headersSent) return res.destroy();
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
    if (_req.admin) return res.status(status).json({ error: error.message || '服务器错误' });
    res.status(status).json({ error: status === 413 ? '内容过长，请缩短后重试' : '暂时无法完成请求，请稍后重试' });
  });

  // Legacy critiques remain readable. Only Astra runs automatically on publication.
  astra.backfill().catch((error) => console.error('Astra backfill failed', error.name));
  annualTimelineInsightQueue.enqueueInsight();
  timelineTitleQueue.enqueueTitles();

  return app;
}

// PM2 launches through its container and deploys through the current symlink.
const entryPath = process.env.pm_exec_path || process.argv[1];
if (entryPath && realpathSync(entryPath) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4210);
  const app = await createApp();
  const server = app.listen(port, '0.0.0.0', () => console.log(`PrinceVlog listening on port ${port}`));
  // Let pending writes (including the short visit batch) finish on PM2 reload.
  const close = () => {
    server.close(() => { void app.locals.flushVisits(); });
    server.closeIdleConnections?.();
  };
  process.once('SIGTERM', close);
  process.once('SIGINT', close);
}
