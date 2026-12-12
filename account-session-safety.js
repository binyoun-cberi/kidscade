(() => {
  'use strict';

  function storage() { return window.KidscadeStorage || null; }

  function syncDisplayedPlaytimeFromHistory() {
    if (!window.KidscadeAccount?.account) return false;
    const history = window.KidscadeProfileHistory?.loadHistory?.();
    if (!history?.games) return false;
    const seconds = Object.values(history.games).reduce((sum, record) => sum + Math.max(0, Math.floor(Number(record?.seconds || 0))), 0);
    const s = storage();
    if (!s) return false;
    s.setRaw('playtimeSeconds', seconds);
    s.setRaw('legacyPlaytimeMinutes', Math.floor(seconds / 60));
    return true;
  }

  function boot() {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (syncDisplayedPlaytimeFromHistory() || attempts > 80) clearInterval(timer);
    }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once:true });
  else boot();
})();