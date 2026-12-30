import React from 'react';
import { ArrowUpRight, MailOpen } from 'lucide-react';
import { getCuratedArticle } from '../island/yearChronicle.js';
import { frameFor } from './frames.js';

export function LetterCollection({ articles, Link }) {
  return (
    <section className="letter-collection" aria-label="老友回信">
      {articles.map(article => {
        const { yearKey } = getCuratedArticle(article);
        const frame = frameFor(yearKey);
        return (
          <Link key={article.id} className="envelope" to={`/article/${encodeURIComponent(article.slug)}#astra`}>
            <div className="envelope-head">
              <span><MailOpen size={17} /> {yearKey ? `写给 ${yearKey} 年的你` : '一封短笺'}</span>
              {frame.preview && <img src={frame.preview} width="74" height="54" loading="lazy" alt="" />}
            </div>
            <h2>{article.astraTitle}</h2>
            {article.astraQuote && <p>“{article.astraQuote}”</p>}
            <div className="envelope-foot"><span>{article.title}</span><ArrowUpRight size={19} /></div>
          </Link>
        );
      })}
    </section>
  );
}
