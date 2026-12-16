/* Local-only music for history games. Never uploads or stores the selected file. */
(() => {
  'use strict';
  const script = document.currentScript;
  const anchor = document.querySelector(script.dataset.mount);
  if (!anchor || document.getElementById('history-local-bgm')) return;
  const panel = document.createElement('details');
  panel.id = 'history-local-bgm';
  panel.style.cssText = 'margin:8px 0;padding:8px 12px;border:1px solid currentColor;border-radius:10px;font:inherit;font-size:13px;';
  panel.innerHTML = '<summary style="cursor:pointer;font-weight:700">배경음악 · 내 음원</summary><div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px"><label>음원 선택 <input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a" style="max-width:100%;width:220px;font:inherit"></label><button type="button" disabled>재생</button><label>음량 <input type="range" min="0" max="100" value="20" style="width:76px"></label><span role="status" aria-live="polite">이 기기에서만 재생 · 서버 전송 없음</span></div>';
  anchor.after(panel);
  const file = panel.querySelector('input[type=file]');
  const volume = panel.querySelector('input[type=range]');
  const play = panel.querySelector('button');
  const status = panel.querySelector('[role=status]');
  const summary = panel.querySelector('summary');
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  let url = '', generation = 0;
  const sync = () => {
    play.textContent = audio.paused ? '재생' : '일시정지';
    summary.textContent = audio.paused ? '배경음악 · 내 음원' : '배경음악 · 재생 중';
  };
  const settings = () => window.KidscadeAudio?.getSettings?.() || {};
  const syncVolume = () => {
    const current = settings();
    audio.muted = Boolean(current.muted);
    audio.volume = Number(volume.value) / 100 * Math.max(0, Math.min(1, current.volume ?? 1));
  };
  const release = () => {
    generation++;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (url) URL.revokeObjectURL(url);
    url = '';
    play.disabled = true;
    sync();
  };
  file.addEventListener('change', () => {
    const selected = file.files?.[0];
    release();
    if (!selected) return;
    if (selected.size > 30 * 1024 * 1024 || !(selected.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(selected.name))) {
      status.textContent = '30MB 이하의 오디오 파일을 선택하세요.';
      file.value = '';
      return;
    }
    url = URL.createObjectURL(selected);
    audio.src = url;
    play.disabled = false;
    status.textContent = '선택 완료 · 재생 버튼을 눌러 주세요.';
  });
  play.addEventListener('click', async () => {
    if (!url) return;
    if (!audio.paused) { audio.pause(); return; }
    const attempt = generation;
    syncVolume();
    try {
      await audio.play();
      if (attempt === generation) status.textContent = audio.muted ? '전체 소리가 꺼져 있어요.' : '반복 재생 중';
    } catch (_) {
      if (attempt === generation) status.textContent = '재생할 수 없어요. 파일이나 소리 설정을 확인하세요.';
    }
  });
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  audio.addEventListener('error', () => { if (url) { status.textContent = '지원하지 않거나 손상된 음원이에요.'; sync(); } });
  volume.addEventListener('input', syncVolume);
  const unsubscribe = window.KidscadeAudio?.subscribe?.(syncVolume);
  syncVolume();
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });
  window.addEventListener('pagehide', event => { if (event.persisted) audio.pause(); else { release(); unsubscribe?.(); } });
})();
