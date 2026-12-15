(() => {
  'use strict';

  const STYLE_ID = 'kidscade-achievement-gallery-style';
  const ENTRY_ID = 'kc-achievement-entry';
  const OVERLAY_ID = 'kc-achievement-overlay';
  const TOAST_ID = 'kc-achievement-toast-stack';
  const TYPE_LABELS = Object.freeze({
    normal:'일반',
    challenge:'도전',
    secret:'비밀'
  });

  let toastQueue = [];
  let toastBusy = false;

  function api() {
    return window.KidscadeAchievements || null;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[ch]));
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, Number(value) || 0));
  }

  function gameTitle(gameId) {
    if (gameId === 'kidscade') return 'Kidscade 전체';
    const game = window.KidscadeCatalog?.games?.find?.(item => String(item?.id || '') === String(gameId || ''));
    return String(game?.title || gameId || '게임');
  }

  function installStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${ENTRY_ID}{grid-column:1/-1;padding:0 12px 12px}
      #${ENTRY_ID} *{box-sizing:border-box}
      .kca-entry-btn{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;align-items:center;text-align:left;padding:11px 12px;border:1px solid rgba(124,58,237,.18);border-radius:14px;background:linear-gradient(135deg,rgba(124,58,237,.09),rgba(14,165,233,.08));color:inherit;cursor:pointer}
      .kca-entry-btn:hover{transform:translateY(-1px);box-shadow:0 8px 22px rgba(30,41,59,.08)}
      .kca-entry-title{font-size:.82rem;font-weight:950;color:#4c1d95}
      .kca-entry-note{display:block;margin-top:2px;font-size:.64rem;font-weight:800;color:#64748b}
      .kca-entry-count{font-size:.8rem;font-weight:1000;color:#7c3aed}
      .kca-entry-track{grid-column:1/-1;height:7px;border-radius:999px;background:rgba(148,163,184,.24);overflow:hidden}
      .kca-entry-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#7c3aed,#0ea5e9)}
      body.dark-mode .kca-entry-btn{border-color:rgba(167,139,250,.28);background:linear-gradient(135deg,rgba(124,58,237,.22),rgba(14,165,233,.14))}
      body.dark-mode .kca-entry-title{color:#ddd6fe}
      body.dark-mode .kca-entry-note{color:#94a3b8}

      #${OVERLAY_ID}[hidden]{display:none!important}
      #${OVERLAY_ID}{position:fixed;inset:0;z-index:42000;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.68);backdrop-filter:blur(8px)}
      .kca-dialog{width:min(900px,96vw);max-height:min(88dvh,900px);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(148,163,184,.22);border-radius:26px;background:#f8fafc;color:#0f172a;box-shadow:0 28px 90px rgba(15,23,42,.36)}
      body.dark-mode .kca-dialog{background:#111827;color:#f8fafc;border-color:#334155}
      .kca-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:20px 22px 14px;border-bottom:1px solid rgba(148,163,184,.18)}
      .kca-kicker{font-size:.64rem;font-weight:1000;letter-spacing:.16em;color:#7c3aed}
      .kca-head h2{margin:4px 0 3px;font-size:clamp(1.35rem,3vw,2rem);letter-spacing:-.04em}
      .kca-head p{margin:0;color:#64748b;font-size:.78rem;font-weight:750}
      body.dark-mode .kca-head p{color:#94a3b8}
      .kca-close{width:38px;height:38px;border:0;border-radius:12px;background:rgba(148,163,184,.16);color:inherit;font-size:23px;cursor:pointer}
      .kca-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:14px 22px}
      .kca-stat{padding:12px;border-radius:16px;background:#fff;border:1px solid rgba(148,163,184,.16)}
      body.dark-mode .kca-stat{background:#1f2937;border-color:#334155}
      .kca-stat b{display:block;font-size:1.18rem}
      .kca-stat span{display:block;margin-top:2px;color:#64748b;font-size:.68rem;font-weight:850}
      body.dark-mode .kca-stat span{color:#94a3b8}
      .kca-body{overflow:auto;padding:0 22px 24px}
      .kca-game{margin-top:14px;border:1px solid rgba(148,163,184,.18);border-radius:20px;background:#fff;overflow:hidden}
      body.dark-mode .kca-game{background:#182234;border-color:#334155}
      .kca-game-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 15px;border-bottom:1px solid rgba(148,163,184,.14)}
      .kca-game-head b{font-size:.92rem}
      .kca-game-head span{font-size:.7rem;font-weight:900;color:#7c3aed}
      .kca-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:12px}
      .kca-item{display:grid;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:11px;border:1px solid rgba(148,163,184,.16);border-radius:15px;background:rgba(248,250,252,.82)}
      body.dark-mode .kca-item{background:rgba(15,23,42,.66);border-color:#334155}
      .kca-item.locked{opacity:.78}
      .kca-icon{width:42px;height:42px;display:grid;place-items:center;border-radius:13px;background:linear-gradient(135deg,#ede9fe,#e0f2fe);font-size:22px}
      body.dark-mode .kca-icon{background:linear-gradient(135deg,#312e81,#164e63)}
      .kca-copy{min-width:0}
      .kca-title-row{display:flex;align-items:center;justify-content:space-between;gap:6px}
      .kca-title{font-size:.78rem;font-weight:1000}
      .kca-type{flex:0 0 auto;padding:3px 6px;border-radius:999px;background:rgba(124,58,237,.1);color:#6d28d9;font-size:.55rem;font-weight:1000}
      body.dark-mode .kca-type{color:#c4b5fd;background:rgba(124,58,237,.22)}
      .kca-desc{margin-top:3px;color:#64748b;font-size:.64rem;line-height:1.45;font-weight:700}
      body.dark-mode .kca-desc{color:#94a3b8}
      .kca-progress{margin-top:7px;height:6px;border-radius:999px;background:rgba(148,163,184,.2);overflow:hidden}
      .kca-progress i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#7c3aed,#0ea5e9)}
      .kca-progress-text{margin-top:3px;color:#64748b;font-size:.58rem;font-weight:900;text-align:right}
      body.dark-mode .kca-progress-text{color:#94a3b8}

      #${TOAST_ID}{position:fixed;top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));z-index:50000;width:min(360px,calc(100vw - 28px));pointer-events:none}
      .kca-toast{display:grid;grid-template-columns:48px minmax(0,1fr);gap:11px;padding:13px 14px;margin-bottom:8px;border:1px solid rgba(250,204,21,.45);border-radius:18px;background:rgba(15,23,42,.96);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.3);transform:translateY(-12px);opacity:0;transition:.22s ease}
      .kca-toast.show{transform:translateY(0);opacity:1}
      .kca-toast-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(135deg,#fef3c7,#fde68a);font-size:25px}
      .kca-toast-kicker{font-size:.58rem;font-weight:1000;letter-spacing:.12em;color:#facc15}
      .kca-toast-title{margin-top:2px;font-size:.88rem;font-weight:1000}
      .kca-toast-desc{margin-top:2px;color:#cbd5e1;font-size:.66rem;font-weight:700;line-height:1.4}

      @media(max-width:680px){
        #${OVERLAY_ID}{padding:8px}
        .kca-dialog{width:100%;max-height:94dvh;border-radius:20px}
        .kca-head{padding:16px 15px 12px}
        .kca-summary{padding:11px 15px;gap:6px}
        .kca-stat{padding:9px}
        .kca-stat b{font-size:1rem}
        .kca-body{padding:0 12px 18px}
        .kca-grid{grid-template-columns:1fr;padding:9px}
      }
    `;
    style.textContent += `
      .kca-framed{outline:3px solid var(--rim)!important;outline-offset:-3px}
      #kc-player-title,.kca-equip{display:inline-block;padding:5px 9px;font-size:12px;font-weight:bold;color:white;border-radius:7px;text-shadow:0 1px 2px #0009}
      .kca-equip{min-height:44px;margin-top:6px;border:0;background:#225641;cursor:pointer}
      .kca-equip[aria-pressed=true]{background:#70461c}
      .kca-dialog{border-radius:15px;--book:#215540;--gold:#e2b55d}
      .kca-dialog .kca-head{background:#163f36;color:#fff;align-items:center}
      .kca-dialog .kca-head p,.kca-dialog .kca-kicker{color:#d2e8cf}
      .kca-dialog .kca-close{width:44px;height:44px}
      .kca-dialog .kca-summary{padding-block:9px}
      .kca-dialog .kca-stat,.kca-dialog .kca-game{border-radius:9px;box-shadow:none}
      .kca-tools{display:flex;gap:7px;flex-wrap:wrap;padding:0 16px 12px}
      .kca-tools input,.kca-tools select{min-width:0;min-height:44px;border:1px solid #8da89e;background:#fff;color:#173c30;border-radius:7px;padding:6px 9px;font:inherit;font-size:14px}
      .kca-tools input{flex:1 1 120px}
      .kca-dialog .kca-grid{grid-template-columns:repeat(auto-fill,minmax(min(144px,100%),1fr));padding:9px}
      .kca-dialog .kca-item{display:block;position:relative;text-align:center;border-radius:8px;opacity:1;padding:10px 6px}
      .kca-dialog .kca-title-row{display:block}
      .kca-dialog .kca-type{display:block;margin:6px auto 0;width:max-content}
      .kca-dialog .kca-icon{display:grid;place-items:center;margin:2px auto 10px;width:54px;height:54px;border-radius:50%;font-size:26px;background:#e1e6e5;border:3px double #91a29d;filter:grayscale(1)}
      .kca-dialog .unlocked .kca-icon{background:#fff2c2;border-color:#ae7713;filter:none}
      .kca-dialog .unlocked{border:1px solid var(--gold)}
      .kca-dialog .kca-desc{font-size:12px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}
      .kca-dialog .kca-progress i{background:#368461}
      .kca-dialog .kca-progress-text{font-size:12px;text-align:center}
      .kca-dialog .kca-game-head{flex-wrap:wrap}
      .kca-play{min-height:44px;border-radius:7px;background:#e0f1e2;color:#143e2c;font-weight:800;border:1px solid #a4cfb0;padding:5px 12px;cursor:pointer}
      .kca-body{min-height:0;overscroll-behavior:contain}
      .kca-game{content-visibility:auto;contain-intrinsic-size:auto 240px}
      @media(max-width:500px){.kca-dialog .kca-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.kca-head p{display:none}.kca-tools{padding-inline:10px}}
    `;
    document.head.appendChild(style);
  }

  function ensureEntry() {
    const host = document.querySelector('.kc-side-card.avatar-shell');
    if (!host) return false;
    let entry = document.getElementById(ENTRY_ID);
    if (!entry) {
      entry = document.createElement('div');
      entry.id = ENTRY_ID;
      entry.innerHTML = '<button class="kca-entry-btn" type="button" aria-label="업적 도감 열기"><span><span class="kca-entry-title">🏆 업적 도감</span><span class="kca-entry-note">게임에서 실제로 남긴 결과와 주요 목표를 한곳에서 봐요.</span></span><strong class="kca-entry-count">0 / 0</strong><span class="kca-entry-track" aria-hidden="true"><i style="width:0%"></i></span></button>';
      host.appendChild(entry);
      entry.querySelector('button')?.addEventListener('click', open);
    }
    return true;
  }

  function ensureOverlay() {
    let overlay = document.getElementById(OVERLAY_ID);
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.hidden = true;
    overlay.innerHTML = '<section class="kca-dialog" role="dialog" aria-modal="true" aria-labelledby="kca-title"><header class="kca-head"><div><div class="kca-kicker">ACHIEVEMENT BOOK</div><h2 id="kca-title">업적 도감</h2><p>새로운 목표를 찾고 보상 아이템을 확인하세요.</p></div><button class="kca-close" type="button" aria-label="업적 도감 닫기">×</button></header><div class="kca-summary"></div><div class="kca-tools"><input type="search" aria-label="업적 검색" placeholder="게임 · 업적 · 아이템 검색"><select aria-label="업적 분류"><option value="all">전체 업적</option><option value="pending">도전 중</option><option value="earned">획득 완료</option><option value="gear">의상 보상</option><option value="secret">비밀 업적</option></select></div><div class="kca-body"></div></section>';
    document.body.appendChild(overlay);
    overlay.querySelector('.kca-tools').addEventListener('input',()=>{
      overlay.querySelector('.kca-body').scrollTop=0;
      renderOverlay();
    });
    overlay.querySelector('.kca-close')?.addEventListener('click', close);
    overlay.addEventListener('click', event => {
      const launch=event.target.closest?.('[data-achievement-game]');
      if(launch && window.KidscadePlay?.open){close();window.KidscadePlay.open(launch.dataset.achievementGame);return}
      const button=event.target.closest?.('[data-frame]');
      if(button){
        const id=button.dataset.frame;
        const key=frameKey();
        if(!key||!frames.has(id)||!api()?.getGameProgress('kidscade').items.some(x=>x.unlocked&&x.id===id))return;
        try{
          if(selectedFrame()===id)localStorage.removeItem(key);
          else localStorage.setItem(key,id);
        }catch{button.textContent='기기 저장 불가';return}
        applyFrame();
        overlay.querySelectorAll('[data-frame]').forEach(el=>{
          const active=el.dataset.frame===selectedFrame();
          el.setAttribute('aria-pressed',String(active));el.textContent=active?'칭호 해제':'칭호 장착';
        });
      }
      if (event.target === overlay) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !overlay.hidden) close();
    });
    return overlay;
  }

  function ensureToastHost() {
    let host = document.getElementById(TOAST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = TOAST_ID;
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }

  function renderEntry() {
    const achievements = api();
    const entry = document.getElementById(ENTRY_ID);
    if (!achievements || !entry) return false;
    const summary = achievements.getSummary?.() || { unlocked:0, total:0, percent:0 };
    const count = entry.querySelector('.kca-entry-count');
    const bar = entry.querySelector('.kca-entry-track i');
    if (count) count.textContent = summary.unlocked + ' / ' + summary.total;
    if (bar) bar.style.width = clamp(summary.percent, 0, 100) + '%';
    return true;
  }

  // Profile frames are optional cosmetic titles. Never change outfit codes or ownership.
  const frames = new Map([
    ['explorer_15','#468862'],['explorer_30','#227f9f'],['explorer_60','#a75727'],
    ['explorer_100','#4b50b7'],['explorer_150','#8f499d'],['winner_2','#a96c41'],
    ['winner_4','#657488'],['winner_6','#b78319'],['winner_8','#bb3455']
  ].map(([name,color])=>['kidscade.'+name,color]));
  function frameKey(){
    const account=window.KidscadeAccount?.account;
    return account?.role==='student'&&account.loginId?'kidscade_local_title_v1:'+encodeURIComponent(account.loginId):'';
  }
  function selectedFrame(){
    try{return localStorage.getItem(frameKey())||''}catch{return ''}
  }
  function applyFrame(){
    const id=selectedFrame();
    const item=id&&frames.has(id)&&api()?.getGameProgress?.('kidscade')?.items.find(x=>x.id===id&&x.unlocked);
    for(const el of document.querySelectorAll('#avatar-plaza-preview,.kc-game-portrait')){
      el.classList.toggle('kca-framed',!!item);
      if(item)el.style.setProperty('--rim',frames.get(id));
      else el.style.removeProperty('--rim');
    }
    const host=document.querySelector('#avatar-plaza .avatar-plaza-actions');
    let label=document.getElementById('kc-player-title');
    if(!item){label?.remove();return}
    if(!host)return;
    if(!label){label=document.createElement('span');label.id='kc-player-title';host.prepend(label)}
    const title=item.icon+' '+item.title;
    if(label.textContent!==title)label.textContent=title;
    label.style.backgroundColor=frames.get(id);
  }
  function badgeCard(item){
    const html=achievementMarkup(item);
    if(!frames.has(item.id))return html;
    const active=selectedFrame()===item.id;
    const action=item.unlocked&&frameKey()?'<button type="button" class="kca-equip" data-frame="'+item.id+'" aria-pressed="'+active+'">'+(active?'칭호 해제':'칭호 장착')+'</button>':'<small>칭호 · 초상화 테두리</small>';
    return html.replace('</article>',action+'</article>');
  }
  function achievementMarkup(item) {
    const hidden = item.hidden && !item.unlocked;
    const title = hidden ? '???' : item.title;
    const description = hidden ? '조건을 발견하면 공개되는 비밀 업적이에요.' : item.description;
    const reward = hidden ? null : window.KidscadeAvatarRewards?.getGameReward?.(item.gameId);
    const linked = reward?.achievementIds.includes(item.id)
      ? '<div class="kca-desc">연결 아이템 · ' + escapeHtml(reward.label) +
        (reward.achievementIds.length > 1 ? ' (관련 업적 모두 필요)' : '') + '</div>' : '';
    const icon = item.unlocked ? item.icon : (hidden ? '🔒' : item.icon);
    const type = TYPE_LABELS[item.type] || '일반';
    const progress = item.target > 1 ? Math.min(item.target, Math.max(0, Number(item.progress) || 0)) : (item.unlocked ? 1 : 0);
    const percent = item.target > 0 ? Math.round(progress / item.target * 100) : 0;
    const progressMarkup = item.target > 1
      ? '<div class="kca-progress"><i style="width:' + clamp(percent,0,100) + '%"></i></div><div class="kca-progress-text">' + progress + ' / ' + item.target + '</div>'
      : '';
    return '<article class="kca-item ' + (item.unlocked ? 'unlocked' : 'locked') + '"><div class="kca-icon">' + escapeHtml(icon) + '</div><div class="kca-copy"><div class="kca-title-row"><span class="kca-title">' + escapeHtml(item.unlocked ? '✅ ' + title : title) + '</span><span class="kca-type">' + escapeHtml(type) + '</span></div><div class="kca-desc">' + escapeHtml(description) + '</div>' + linked + progressMarkup + '</div></article>';
  }

  function renderOverlay() {
    const achievements = api();
    const overlay = document.getElementById(OVERLAY_ID);
    if (!achievements || !overlay) return false;
    const summary = achievements.getSummary?.() || { unlocked:0, total:0, percent:0, playedGames:0 };
    const defs = achievements.getDefinitions?.() || [];
    const ids = [];
    defs.forEach(def => {
      if (!ids.includes(def.gameId)) ids.push(def.gameId);
    });
    ids.sort((a,b) => {
      if (a === 'kidscade') return -1;
      if (b === 'kidscade') return 1;
      return gameTitle(a).localeCompare(gameTitle(b), 'ko');
    });

    const summaryEl = overlay.querySelector('.kca-summary');
    if (summaryEl) {
      summaryEl.innerHTML =
        '<div class="kca-stat"><b>' + summary.unlocked + ' / ' + summary.total + '</b><span>달성 업적</span></div>' +
        '<div class="kca-stat"><b>' + summary.percent + '%</b><span>전체 달성률</span></div>' +
        '<div class="kca-stat"><b>' + (summary.trackedGames || 0) + '개</b><span>기록 있는 게임</span></div>';
    }

    const body = overlay.querySelector('.kca-body');
    if (body) {
      const query=overlay.querySelector('input').value.trim().toLowerCase();
      const mode=overlay.querySelector('select').value;
      const snapshot=achievements.loadAchievementState?.();
      const groups=ids.map(gameId=>{
        const group=achievements.getGameProgress?.(gameId,snapshot);
        if(!group?.total)return null;
        const name=gameTitle(gameId);
        const items=group.items.filter(item=>{
          if(mode==='earned'&&!item.unlocked||mode==='pending'&&item.unlocked)return false;
          if(mode==='secret'&&!item.hidden)return false;
          const reward=window.KidscadeAvatarRewards?.getGameReward?.(gameId);
          const linked=reward?.achievementIds.includes(item.id)&&(!item.hidden||item.unlocked);
          if(mode==='gear'&&!linked)return false;
          const info=item.hidden&&!item.unlocked?'':item.title+' '+item.description+' '+(linked?reward.label:'');
          return (name+' '+info).toLowerCase().includes(query);
        });
        if (!items.length)return null;
        return {name,gameId,group,items};
      }).filter(Boolean);
      let offset=0;
      function next(){
        const slice=groups.slice(offset,offset+8);
        const play=id=>id!=='kidscade'&&window.KidscadePlay?.open&&window.KidscadeCatalog?.games?.some(g=>g.id===id&&!g.disabled)?
          '<button type="button" class="kca-play" data-achievement-game="'+escapeHtml(id)+'">게임 시작</button>':'';
        const html=slice.map(({name,group,items,gameId})=>
          '<section class="kca-game"><div class="kca-game-head"><b>'+escapeHtml(name)+'</b><span>'+group.unlocked+' / '+group.total+' · '+group.percent+'%</span>'+play(gameId)+'</div><div class="kca-grid">'+items.map(badgeCard).join('')+'</div></section>'
        ).join('');
        offset+=slice.length;
        body.insertAdjacentHTML('beforeend',html);
        if(offset<groups.length){
          const more=document.createElement('button');
          more.type='button';more.className='kca-equip';more.textContent='게임 더 보기 ('+offset+' / '+groups.length+')';
          more.onclick=()=>{more.remove();next()};body.appendChild(more);
        }
      }
      body.innerHTML=groups.length?'':'<p role="status">해당하는 업적이 없어요.</p>';
      next();
    }
    return true;
  }

  function render() {
    renderEntry();
    if (!document.getElementById(OVERLAY_ID)?.hidden) renderOverlay();
  }

  function open() {
    const overlay = ensureOverlay();
    renderOverlay();
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    overlay.querySelector('.kca-close')?.focus?.();
  }

  function close() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = '';
  }

  function enqueueToast(detail) {
    if (!detail?.achievement) return;
    toastQueue.push(detail);
    pumpToast();
  }

  function pumpToast() {
    if (toastBusy || !toastQueue.length) return;
    toastBusy = true;
    const detail = toastQueue.shift();
    const achievement = detail.achievement;
    const host = ensureToastHost();
    const toast = document.createElement('div');
    toast.className = 'kca-toast';
    toast.innerHTML = '<div class="kca-toast-icon">' + escapeHtml(achievement.icon || '🏆') + '</div><div><div class="kca-toast-kicker">업적 달성!</div><div class="kca-toast-title">' + escapeHtml(achievement.title || '새 업적') + '</div><div class="kca-toast-desc">' + escapeHtml(achievement.description || '') + '</div></div>';
    host.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    window.setTimeout(() => {
      toast.classList.remove('show');
      window.setTimeout(() => {
        toast.remove();
        toastBusy = false;
        pumpToast();
      }, 240);
    }, 2800);
  }

  function mount() {
    if (!api()) return false;
    installStyles();
    const mounted = ensureEntry();
    ensureOverlay();
    ensureToastHost();
    if (mounted) renderEntry();
    applyFrame();
    return mounted;
  }

  function start() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once:true });
    else mount();

    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (mount() || attempts >= 60) window.clearInterval(timer);
    }, 250);

    document.addEventListener('kidscade:account-changed',()=>{applyFrame();render()});
    document.addEventListener('kidscade:portrait-ready',applyFrame);
    document.addEventListener('kidscade:catalog-ready', mount);
    document.addEventListener('kidscade:achievements-changed', render);
    document.addEventListener('kidscade:achievement-unlocked', event => {
      render();
      enqueueToast(event?.detail || {});
    });
    window.addEventListener('pageshow', mount);
  }

  window.KidscadeAchievementGallery = Object.freeze({ mount, render, open, close });
  start();
})();
