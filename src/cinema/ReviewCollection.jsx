import React from 'react';
import { ArrowUpRight, Quote } from 'lucide-react';

export function ReviewCollection({ articles, Link }) {
  return (
    <section className="review-collection" aria-label="Astra 评价">
      {articles.map(article => (
        <Link key={article.id} className="review-card" to={`/article/${encodeURIComponent(article.slug)}#astra`}>
          <div className="review-source">
            <span>评《{article.title}》</span>
            <ArrowUpRight size={19} aria-hidden="true" />
          </div>
          <h2>{article.astraTitle}</h2>
          {article.astraQuote && <blockquote aria-label="原文摘录">
            <Quote size={16} aria-hidden="true" />
            <span>{article.astraQuote}</span>
          </blockquote>}
        </Link>
      ))}
    </section>
  );
}
