import React, { useEffect } from 'react';
import { ArrowRight, Clock, MapPin, Sparkles, X } from 'lucide-react';
import { YEAR_CHRONICLE } from './yearChronicle.js';

const ORDERED_YEARS = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];

export function TimeMachineModal({ open, onClose, years = [], onTravelYear }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const yearMap = new Map();
  (years || []).forEach((y) => {
    if (y?.year != null) yearMap.set(String(y.year), y);
  });

  const keys = ORDERED_YEARS.filter((k) => yearMap.size === 0 || yearMap.has(k) || YEAR_CHRONICLE[k]);
  // Include any extra real year beyond 2018-2026 if present
  yearMap.forEach((_, k) => {
    if (!keys.includes(k)) keys.push(k);
  });
  keys.sort();

  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div
        className="island-modal timemachine-modal"
        role="dialog"
        aria-modal="true"
        aria-label="人生时间机器"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="island-modal-head">
          <div>
            <span><Clock size={12} /> TIME MACHINE · 时间灯塔跃迁台</span>
            <h2>人生时间机器</h2>
            <p>选择一个年份，镜头将驶向北方「时间灯塔」，带你回到当年的真实记录与生活节点。</p>
          </div>
          <button type="button" className="island-modal-close" aria-label="关闭时间机器" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="timemachine-grid">
          {keys.map((key) => {
            const meta = YEAR_CHRONICLE[key];
            const real = yearMap.get(key);
            const articleCount = real?.articleCount ?? real?.articles?.length ?? (key ? 1 : 0);
            const eventCount = real?.eventCount ?? real?.events?.length ?? 0;
            const photoCount = real?.photoCount ?? real?.photos?.length ?? 0;
            const accent = meta?.palette?.accent || '#0f766e';
            const bg = meta?.palette?.bg || '#f4efe4';
            return (
              <button
                key={key}
                type="button"
                className="tm-year-card"
                style={{ '--tm-accent': accent, '--tm-bg': bg }}
                onClick={() => onTravelYear?.(key)}
              >
                <div className="tm-year-top">
                  <span className="tm-year-code">{meta?.code || `YR.${key}`}</span>
                  <small>{meta?.era || '年度档案'}</small>
                </div>
                <strong className="tm-year-num">{key}</strong>
                <p className="tm-year-sub">{meta?.subtitle || real?.theme || '沿着时间，回看这一年'}</p>
                <div className="tm-year-foot">
                  <span className="tm-year-city">
                    {meta?.city ? <><MapPin size={11} /> {meta.city}</> : <><Sparkles size={11} /> 真实档案</>}
                  </span>
                  <span className="tm-year-stats">
                    {articleCount > 0 ? `${articleCount} 篇` : null}
                    {eventCount > 0 ? ` · ${eventCount} 节点` : null}
                    {photoCount > 0 ? ` · ${photoCount} 图` : null}
                  </span>
                </div>
                <em className="tm-year-go">跃迁至 {key} <ArrowRight size={12} /></em>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
