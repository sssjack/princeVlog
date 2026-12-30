import { isAnnualArticle } from '../island/yearChronicle.js';
import islandChart from '../assets/island-chart.webp';

// URLs alone are bundled. The player fetches one full panorama and a strip of thumbnails.
const artwork = import.meta.glob('../assets/cinema/*.webp', { eager: true, import: 'default' });
const thumbnails = import.meta.glob('../assets/cinema/thumbs/*.webp', { eager: true, import: 'default' });

const chapters = {
  2018: {
    place: '山东 · 威海', name: '十个计划', title: '二十岁的十个计划',
    caption: '元旦那天，我在一张 B5 纸上写下十个计划。后来，我换了四份工作，买了第一台二手电脑。',
    alt: '窗外是威海的海岸，阳光落在旧电脑和摊开的纸上', position: '63%'
  },
  2019: {
    place: '广东 · 深圳', name: '南下', title: '为什么不去南方',
    caption: '同事随口问了我一句。过年的时候，别人忙着团圆，我已经买好了去南方的车票。',
    alt: '背着行囊的年轻人第一次望向深圳的天际线'
  },
  2020: {
    place: '山东 · 威海', name: '创业', title: '租一间办公室',
    caption: '八月，我告别深圳，回到威海。搬进新办公室的那天，我开始给自己打工。',
    alt: '新办公室的窗前摆着纸箱和一把钥匙'
  },
  2021: {
    place: '山东 · 威海', name: '转行', title: '只剩九百元的春天',
    caption: '退掉办公室后，我每天去城市书店学六个小时编程。六月，我第二次去了深圳。',
    alt: '春天的阳光透过书店的窗户，一个人正在学习编程'
  },
  2022: {
    place: '广东 · 深圳', name: '口琴', title: '下班后吹支曲子',
    caption: '第三次来到深圳，我成了程序员。压力最大的时候，一把小小的口琴帮了忙。',
    alt: '夜幕下的深圳，一个人在阳台吹口琴'
  },
  2023: {
    place: '广东 · 深圳', name: '最后一科', title: '爸，快了，快了',
    caption: '父亲在电话里问，怎么还没考完。那年十月，我在长沙走出了最后一科的考场。',
    alt: '窗前的青年在星光下接电话，身边摊着复习资料'
  },
  2024: {
    place: '安徽 · 黄山', name: '雨夜', title: '天黑了，还在山上',
    caption: '我们约好全程不坐索道。山路曲折，台阶陡峭，走着走着，天黑了，雨也下了起来。',
    alt: '雨夜的黄山，手电光照亮湿漉漉的石阶', position: '73%'
  },
  2025: {
    place: '四川 · 峨眉山', name: '登顶', title: '走了二十二个小时',
    caption: '那年九月，我和朋友登上了峨眉山。走了五年的自考路，也终于抵达了终点。',
    alt: '橘红色外套的登山者站在峨眉山顶，望向日出和云海', position: '74%'
  },
  2026: {
    place: '下一幕', name: '待续', title: '这一页，先留白',
    caption: '今年的年记还没写完。这里有一句短短的预告，和一封写给它的回信。',
    alt: '湖畔的空白笔记本被风吹开'
  }
};

export function frameFor(year) {
  const image = artwork[`../assets/cinema/${year}.webp`];
  const preview = thumbnails[`../assets/cinema/thumbs/${year}.webp`];
  return { ...chapters[year], year, image, preview: preview || image };
}

export function storyImage(article, year, detail = false) {
  const frame = frameFor(year);
  if (frame.image) return detail ? frame.image : frame.preview;
  if (article.slug === 'welcome-to-princevlog' && article.coverUrl?.startsWith('https://images.unsplash.com/photo-1497366754035-f200968a6e72?')) return islandChart;
  return article.coverUrl;
}

export function annualFrames(articles) {
  const frames = new Map();
  for (const article of articles) {
    if (!article.slug || !isAnnualArticle(article) || article.status === 'draft' || article.visibility === 'private') continue;
    const year = String(article.year || '');
    if (!/^20\d{2}$/.test(year) || frames.has(year)) continue;
    const teaser = year === '2026' && article.readingMinutes <= 1 && /敬请期待/.test(article.excerpt || '');
    let frame = frameFor(year);
    if (!frame.image || (year === '2026' && !teaser)) {
      frame = {
        year, name: '年记', title: article.subtitle || article.title,
        caption: article.excerpt, place: '年度记录',
        image: article.coverUrl || frameFor('2026').image, preview: article.coverUrl || frameFor('2026').preview
      };
    }
    if (teaser && !article.astraTitle) frame.caption = '今年的年记还没写完，先在这里留一句短短的预告。';
    frames.set(year, { ...frame, article, teaser });
  }
  return [...frames.values()].sort((a, b) => a.year.localeCompare(b.year));
}
