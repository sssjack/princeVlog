import React, { useEffect, useState } from 'react';
import { CloudRain, Flame, Headphones, VolumeX, Waves, X } from 'lucide-react';
import { soundscapeEngine } from './SoundscapeEngine.js';

const TRACKS = [
  { id: 'ocean', label: '海风轻浪', sub: '记忆海湾潮汐', Icon: Waves, color: '#0284c7' },
  { id: 'rain', label: '林间细雨', sub: '思想森林雨声', Icon: CloudRain, color: '#15803d' },
  { id: 'hearth', label: '壁炉暖光', sub: '冬夜书房炭火', Icon: Flame, color: '#e05a2b' },
];

const PRESETS = [
  { label: '海边读信', levels: { ocean: 0.6, rain: 0, hearth: 0 } },
  { label: '雨夜书房', levels: { ocean: 0, rain: 0.5, hearth: 0.55 } },
  { label: '静谧全关', levels: { ocean: 0, rain: 0, hearth: 0 } },
];

export function SoundscapeModal({ open, onClose, onActiveChange }) {
  const [levels, setLevels] = useState(() => soundscapeEngine.getLevels());

  useEffect(() => {
    const active = Object.values(levels).some((v) => v > 0.01);
    onActiveChange?.(active);
  }, [levels, onActiveChange]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function updateLevel(id, val) {
    soundscapeEngine.setLevel(id, val);
    setLevels(soundscapeEngine.getLevels());
  }

  function applyPreset(preset) {
    Object.entries(preset.levels).forEach(([k, v]) => soundscapeEngine.setLevel(k, v));
    setLevels(soundscapeEngine.getLevels());
  }

  const anyActive = Object.values(levels).some((v) => v > 0.01);

  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div
        className="island-modal soundscape-modal"
        role="dialog"
        aria-modal="true"
        aria-label="群岛环境声景混音台"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="island-modal-head">
          <div>
            <span><Headphones size={12} /> AMBIENT SOUNDSCAPE · 实时程序合成</span>
            <h2>群岛声景混音台</h2>
            <p>纯 Web Audio 实时合成的自然白噪音，不耗流量、默认静音，适合搭配长篇年终总结静心阅读。</p>
          </div>
          <button type="button" className="island-modal-close" aria-label="关闭声景台" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="soundscape-presets" role="group" aria-label="声景快捷组合">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="soundscape-preset-btn" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="soundscape-tracks">
          {TRACKS.map(({ id, label, sub, Icon, color }) => {
            const val = levels[id] || 0;
            return (
              <div key={id} className={`soundscape-row ${val > 0.01 ? 'is-on' : ''}`} style={{ '--track-color': color }}>
                <button
                  type="button"
                  className="soundscape-toggle"
                  onClick={() => updateLevel(id, val > 0.05 ? 0 : 0.55)}
                  aria-pressed={val > 0.01}
                >
                  <Icon size={18} />
                </button>
                <div className="soundscape-meta">
                  <strong>{label}</strong>
                  <small>{sub}</small>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={val}
                  aria-label={`${label}音量`}
                  onChange={(e) => updateLevel(id, parseFloat(e.target.value))}
                />
                <span className="soundscape-pct">{Math.round(val * 100)}%</span>
              </div>
            );
          })}
        </div>

        <footer className="soundscape-foot">
          <small>{anyActive ? '正在播放实时自然声景 · 切页不中断' : '当前静音 · 拖动滑块或点击预设开始'}</small>
          {anyActive ? (
            <button type="button" className="soundscape-mute-btn" onClick={() => applyPreset(PRESETS[2])}>
              <VolumeX size={14} /> 一键静音
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
