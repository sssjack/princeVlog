import React from 'react';
import { BookOpen, Camera, Check, KeyRound, Sparkles, Ticket } from 'lucide-react';
import { playIslandChime } from './config.js';
import { TREASURE_EXHIBITS, useTreasureGame } from './treasure.js';

const ICONS = {
  ticket: Ticket,
  camera: Camera,
  book: BookOpen,
  sparkles: Sparkles,
  key: KeyRound,
};

export function HiddenRelicButton({ exhibitId, soundEnabled = false, onNotify }) {
  const treasure = useTreasureGame();
  const exhibit = TREASURE_EXHIBITS.find((e) => e.id === exhibitId);
  if (!exhibit) return null;
  const found = treasure.has(exhibitId);
  const Icon = ICONS[exhibit.symbol] || Sparkles;

  function handleClick() {
    if (found) return;
    const res = treasure.collect(exhibitId);
    if (!res.added) return;
    playIslandChime(res.unlockedNow ? 'unlock' : 'collect', soundEnabled);
    onNotify?.(
      res.unlockedNow
        ? '恭喜集齐 5 件展品！「迷雾收藏岛」已解锁！'
        : `发现失踪展品「${exhibit.name}」（${res.count}/${treasure.total}）`
    );
  }

  return (
    <button
      type="button"
      className={`hidden-relic-btn ${found ? 'is-found' : ''}`}
      style={{ '--relic-color': exhibit.color }}
      onClick={handleClick}
      disabled={found}
      aria-label={found ? `已收集：${exhibit.name}` : `拾取隐藏展品：${exhibit.shortName}`}
      title={found ? exhibit.name : '发现一件闪光的失踪展品！点击收入图鉴'}
    >
      <Icon size={15} />
      <span>{found ? `已收入：${exhibit.shortName}` : `拾取失踪展品 · ${exhibit.shortName}`}</span>
      {found ? <Check size={14} /> : null}
    </button>
  );
}
