((factory) => {
  const root = typeof window !== 'undefined' ? window : null;
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KidscadeGameFrame = Object.freeze(api);
})(root => {
  'use strict';

  const LOAD_TIMEOUT_MS = 15000;
  const INPUT_LABELS = Object.freeze({ touch:'터치', keyboard:'키보드' });
  const PLAYER_LABELS = Object.freeze({ solo:'혼자', local2:'2인', localMulti:'여럿이', online:'온라인', classroom:'교실' });
  const DIFFICULTY_LABELS = Object.freeze({ easy:'쉬움', medium:'보통', hard:'도전' });

  let current = null;
  let status = 'idle';
  let timer = 0;
  let runtimeCleanup = null;
  let boardRevision = 0;
  const boardRules = Object.freeze({
    high_classroom_war_3d:'한 판의 최고 점수',
    math_pi_memory:'도전 모드에서 정확히 입력한 연속 자릿수',
    high_seed_volleyball:'7점·11점 CPU 경기 성과 (난이도와 점수 차 반영)',
    high_seed_fc_manager:'리그 등급·최종 순위·득실 차',
    swipe_spelling:'일반 모드 20문제 중 첫 시도 정답 수',
    high_bridge_builder:'40개 스테이지별 최고 별 합계 (최대 120별)',
    math_quiz:'30초 · 문제 보고 답 · 승급전 20문제 정답 수, 동점은 풀이 시간',
    fraction_quiz:'30초 · 문제 보고 답 · 승급전 20문제 정답 수, 동점은 풀이 시간',
    science_periodic_memory:'1~20번 주기율표 채우기 · 정답 수, 동점은 풀이 시간',
    math_timing_lcd:'클래식 10초 연속 5회 평균 절대 오차 (작을수록 우수)'
  });

  function cleanText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function formatMetadata(game = {}) {
    const input = (Array.isArray(game.input) ? game.input : [])
      .map(value => INPUT_LABELS[value] || cleanText(value))
      .filter(Boolean);
    const players = (Array.isArray(game.players) ? game.players : [])
      .map(value => PLAYER_LABELS[value] || cleanText(value))
      .filter(Boolean);
    const minutes = Math.max(1, Number(game.sessionMinutes || 0) || 0);
    return [
      input.length ? { icon:'🎮', label:input.join(' · ') } : null,
      { icon:'⏱️', label:`약 ${minutes}분` },
      game.difficulty ? { icon:'◆', label:DIFFICULTY_LABELS[game.difficulty] || cleanText(game.difficulty) } : null,
      players.length ? { icon:'👥', label:players.join(' · ') } : null
    ].filter(Boolean);
  }

  function dom() {
    if (!root?.document) return {};
    return {
      modal: root.document.getElementById('game-modal'),
      iframe: root.document.getElementById('game-iframe'),
      title: root.document.getElementById('modal-title-text'),
      stage: root.document.getElementById('kidscade-game-stage')
    };
  }

  function ensureStage() {
    const refs = dom();
    if (!refs.modal || !refs.iframe) return null;
    if (refs.stage) return refs.stage;

    const stage = root.document.createElement('div');
    stage.id = 'kidscade-game-stage';
    stage.className = 'kc-game-stage hidden';
    stage.setAttribute('aria-live', 'polite');
    stage.innerHTML = `
      <div class="kc-game-stage-card">
        <div class="kc-game-stage-cover-wrap"><img class="kc-game-stage-cover" alt=""></div>
        <div class="kc-game-stage-copy">
          <div class="kc-game-stage-kicker">KIDSCade</div>
          <h2 class="kc-game-stage-title">게임 준비</h2>
          <p class="kc-game-stage-desc"></p>
          <div class="kc-game-stage-meta"></div>
          <details class="kc-game-season-board" hidden>
            <summary>시즌 리더보드</summary>
            <p data-board-rule></p>
            <div class="kc-season-board-controls">
              <label>범위 <select data-board-scope><option value="global">전체</option><option value="class">우리 반</option></select></label>
              <label>시즌 <select data-board-period><option value="current">이번 시즌</option><option value="previous">지난 시즌</option></select></label>
            </div>
            <p data-board-status role="status"></p>
            <button type="button" data-board-join hidden>이번 시즌 공개 순위 참가</button>
            <button type="button" data-board-withdraw hidden>모든 시즌 공개 순위에서 숨기기</button>
            <ol data-board-rows></ol>
            <p data-board-self></p>
            <p data-board-lifetime></p>
            <button type="button" data-board-retry hidden>다시 불러오기</button>
          </details>
          <div class="kc-game-stage-status" hidden></div>
          <div class="kc-game-stage-actions">
            <button class="kc-game-stage-primary" type="button" data-stage-action="start">게임 시작</button>
            <button class="kc-game-stage-secondary" type="button" data-stage-action="cancel">돌아가기</button>
          </div>
        </div>
      </div>`;
    refs.modal.appendChild(stage);
    const board=stage.querySelector('.kc-game-season-board');
    board.addEventListener('toggle',()=>{
      if(board.open&&!board.hidden&&status==='intro')loadSeasonBoard(board);
      else clearSeasonBoard(board);
    });
    board.addEventListener('change',()=>loadSeasonBoard(board));
    root.document.addEventListener('kidscade:account-changed',()=>{
      clearSeasonBoard(board);
      if(status==='intro'&&!board.hidden&&board.open)loadSeasonBoard(board);
    });

    stage.addEventListener('click', event => {
      const button = event.target?.closest?.('[data-stage-action]');
      if (!button) return;
      const action = button.dataset.stageAction;
      if (action === 'start') start();
      else if (action === 'retry') reload();
      else if (action === 'cancel') cancel();
    });
    return stage;
  }

  function stageParts() {
    const stage = ensureStage();
    if (!stage) return {};
    return {
      stage,
      card: stage.querySelector('.kc-game-stage-card'),
      coverWrap: stage.querySelector('.kc-game-stage-cover-wrap'),
      cover: stage.querySelector('.kc-game-stage-cover'),
      kicker: stage.querySelector('.kc-game-stage-kicker'),
      title: stage.querySelector('.kc-game-stage-title'),
      desc: stage.querySelector('.kc-game-stage-desc'),
      meta: stage.querySelector('.kc-game-stage-meta'),
      status: stage.querySelector('.kc-game-stage-status'),
      actions: stage.querySelector('.kc-game-stage-actions'),
      board: stage.querySelector('.kc-game-season-board')
    };
  }

  function clearTimer() {
    if (timer) root?.clearTimeout?.(timer);
    timer = 0;
  }

  function detachRuntimeGuard() {
    try { runtimeCleanup?.(); } catch (_) {}
    runtimeCleanup = null;
  }

  function silenceFrameAudio(iframe, reason = 'frame-reset') {
    let child = null;
    try { child = iframe?.contentWindow || null; } catch (_) {}

    if (child) {
      try {
        const EventCtor = child.CustomEvent || root?.CustomEvent;
        if (EventCtor) child.dispatchEvent(new EventCtor('kidscade:game-exit', { detail:{ reason } }));
      } catch (_) {}
      try {
        child.document?.querySelectorAll?.('audio,video')?.forEach?.(media => {
          try { media.pause?.(); } catch (_) {}
          try { media.currentTime = 0; } catch (_) {}
        });
      } catch (_) {}
      try { child.speechSynthesis?.cancel?.(); } catch (_) {}
    }

    // Games that load audio-manager.js share the parent KidscadeAudio instance.
    // Those sources survive iframe navigation unless the shared manager is stopped here.
    try { root?.KidscadeAudio?.stopAll?.(); } catch (_) {}
  }

  function showStage() {
    const { stage } = stageParts();
    stage?.classList.remove('hidden');
  }

  function hideStage() {
    const { stage } = stageParts();
    stage?.classList.add('hidden');
  }

  function clearSeasonBoard(board) {
    boardRevision++;
    if(!board)return;
    board.querySelector('[data-board-rows]').replaceChildren();
    board.querySelector('[data-board-status]').textContent='';
    board.querySelector('[data-board-self]').textContent='';
    board.querySelector('[data-board-lifetime]').textContent='';
    for(const button of board.querySelectorAll('[data-board-join],[data-board-withdraw],[data-board-retry]')){
      button.hidden=true;button.onclick=null;button.disabled=false;
    }
  }

  async function loadSeasonBoard(board,enabled) {
    if(!board||board.hidden||!board.open||status!=='intro')return;
    clearSeasonBoard(board);
    const revision=boardRevision;
    const account=root.KidscadeAccount?.account;
    const gameId=current?.game?.id;
    const message=board.querySelector('[data-board-status]');
    if(account?.role!=='student'||!account.loginId){message.textContent='로그인한 학생은 시즌 기록에 도전할 수 있어요.';return;}
    const scope=board.querySelector('[data-board-scope]').value;
    const period=board.querySelector('[data-board-period]').value;
    const headers={'x-kidscade-login':account.loginId};
    const query=new URLSearchParams({gameId,scope,period});
    const valid=()=>revision===boardRevision&&board.open&&!board.hidden&&status==='intro'&&current?.game?.id===gameId&&root.KidscadeAccount?.account?.loginId===account.loginId;
    message.textContent='순위를 불러오는 중…';
    try{
      const options={headers,cache:'no-store',credentials:'same-origin'};
      if(typeof enabled==='boolean'){options.method='POST';options.headers['content-type']='application/json';options.body=JSON.stringify({enabled});}
      const response=await root.fetch('/api/account/game-records/leaderboard?'+query,options);
      const data=await response.json();
      if(!valid())return;
      if(!response.ok||!data.ok)throw Error('leaderboard unavailable');
      const days=Math.max(0,Math.ceil((data.season.end-Date.now())/86400000));
      const dateLabel=period==='previous'?'지난 시즌':('종료까지 '+days+'일');
      message.textContent=data.season.title+' · '+dateLabel+' · '+data.participantCount+'명';
      if(data.competitionDisabled)message.textContent='학급 설정으로 공개 경쟁이 꺼져 있어요.';
      else if(scope==='class'&&!data.classAvailable)message.textContent='학급 연결 후 우리 반 순위를 볼 수 있어요.';
      const join=board.querySelector('[data-board-join]');
      join.hidden=data.competitionDisabled||data.participating;
      join.onclick=()=>{
        if(!root.confirm('이번 시즌 대상 게임(현재 10개)의 기록을 무작위 닉네임으로 공개 순위에 표시할까요? 실명과 학교는 공개되지 않아요.'))return;
        loadSeasonBoard(board,true);
      };
      const withdraw=board.querySelector('[data-board-withdraw]');
      withdraw.hidden=!data.hasParticipation;
      withdraw.onclick=()=>{
        if(!root.confirm('모든 시즌의 공개 순위에서 내 기록을 숨길까요? 개인 기록은 유지돼요.'))return;
        loadSeasonBoard(board,false);
      };
      const format=(value,ticks)=>value==null?'기록 없음':(data.averageError?'±'+Number(value).toFixed(3):value)+' '+data.unit+(Number.isInteger(ticks)?' · '+(ticks/10).toFixed(1)+'초':'');
      const list=board.querySelector('[data-board-rows]');
      for(const row of data.top){
        const li=root.document.createElement('li');
        li.className=row.self?'is-self':'';
        const rank=root.document.createElement('b');rank.textContent=row.rank+'위';
        const alias=root.document.createElement('span');alias.textContent=row.alias+(row.self?' (나)':'');
        const score=root.document.createElement('strong');score.textContent=format(row.score,row.ticks);
        li.append(rank,alias,score);list.appendChild(li);
      }
      if(!data.top.length&&!data.competitionDisabled&&!(scope==='class'&&!data.classAvailable)){
        const li=root.document.createElement('li');li.textContent='아직 참가 기록이 없어요.';list.appendChild(li);
      }
      board.querySelector('[data-board-self]').textContent=(data.self?'내 순위 '+data.self.rank+'위 · '+format(data.self.score,data.self.ticks)+' / ':'')+
        '개인 시즌 최고 기록: '+format(data.personalBest,data.personalTicks);
      board.querySelector('[data-board-lifetime]').textContent='나의 역대 최고 기록: '+format(data.lifetimeBest,data.lifetimeTicks);
    }catch(error){
      if(valid()){
        message.textContent='리더보드를 불러오지 못했어요. 게임은 그대로 시작할 수 있어요.';
        const retry=board.querySelector('[data-board-retry]');
        retry.hidden=false;retry.onclick=()=>loadSeasonBoard(board);
      }
    }
  }

  function renderIntro(payload) {
    const p = stageParts();
    if (!p.stage) return false;
    const game = payload.game || {};
    p.card?.classList.remove('is-loading', 'is-error');
    p.kicker.textContent = '게임 준비';
    p.title.textContent = cleanText(game.title || payload.title || '게임');
    p.desc.textContent = cleanText(game.description || '바로 시작할 수 있어요.');
    p.meta.innerHTML = '';
    for (const item of formatMetadata(game)) {
      const chip = root.document.createElement('span');
      chip.className = 'kc-game-stage-chip';
      chip.textContent = `${item.icon} ${item.label}`;
      p.meta.appendChild(chip);
    }
    if (game.cover) {
      p.cover.src = String(game.cover);
      p.cover.alt = `${cleanText(game.title)} 대문`;
      p.coverWrap.hidden = false;
    } else {
      p.cover.removeAttribute('src');
      p.cover.alt = '';
      p.coverWrap.hidden = true;
    }
    p.status.hidden = true;
    clearSeasonBoard(p.board);
    if(p.board){
      p.board.open=false;p.board.hidden=!Object.hasOwn(boardRules,game.id);
      p.board.querySelector('[data-board-rule]').textContent=Object.hasOwn(boardRules,game.id)?'경쟁 기준: '+boardRules[game.id]:'';
      p.board.querySelector('[data-board-scope]').value='global';
      p.board.querySelector('[data-board-period]').value='current';
    }
    p.actions.innerHTML = `
      <button class="kc-game-stage-primary" type="button" data-stage-action="start">게임 시작</button>
      <button class="kc-game-stage-secondary" type="button" data-stage-action="cancel">돌아가기</button>`;
    showStage();
    root.setTimeout?.(() => p.actions.querySelector('[data-stage-action="start"]')?.focus?.(), 0);
    return true;
  }

  function renderLoading() {
    const p = stageParts();
    clearSeasonBoard(p.board);
    if(p.board){p.board.open=false;p.board.hidden=true;}
    if (!p.stage) return;
    p.card?.classList.add('is-loading');
    p.card?.classList.remove('is-error');
    p.kicker.textContent = '불러오는 중';
    p.title.textContent = cleanText(current?.game?.title || '게임');
    p.desc.textContent = '잠깐만요. 게임을 준비하고 있어요.';
    p.status.hidden = false;
    p.status.innerHTML = '<span class="kc-game-stage-spinner" aria-hidden="true"></span><span>게임 파일 확인 중</span>';
    p.actions.innerHTML = '<button class="kc-game-stage-secondary" type="button" data-stage-action="cancel">나가기</button>';
    showStage();
  }

  function safeErrorCode(value) {
    return cleanText(value || 'GAME_ERROR').toUpperCase().replace(/[^A-Z0-9_-]+/g, '_').slice(0, 32) || 'GAME_ERROR';
  }

  function showError(input = {}) {
    if (!current) return false;
    clearTimer();
    detachRuntimeGuard();
    status = 'error';

    const p = stageParts();
    if (!p.stage) return false;
    p.card?.classList.remove('is-loading');
    p.card?.classList.add('is-error');
    p.kicker.textContent = '다시 시도할 수 있어요';
    p.title.textContent = '게임을 불러오지 못했어요';
    p.desc.textContent = cleanText(input.userMessage || '잠시 문제가 생겼어요. 다시 불러오면 대부분 해결돼요.');
    p.status.hidden = false;
    p.status.textContent = `오류 코드 · ${safeErrorCode(input.code)}`;
    p.actions.innerHTML = `
      <button class="kc-game-stage-primary" type="button" data-stage-action="retry">다시 불러오기</button>
      <button class="kc-game-stage-secondary" type="button" data-stage-action="cancel">키즈케이드로 나가기</button>`;
    const refs = dom();
    silenceFrameAudio(refs.iframe, 'error');
    refs.iframe?.classList.add('kc-game-frame-hidden');
    showStage();
    root.setTimeout?.(() => p.actions.querySelector('[data-stage-action="retry"]')?.focus?.(), 0);
    return true;
  }

  function looksLikeNotFound(iframe) {
    try {
      const doc = iframe?.contentDocument;
      if (!doc) return false;
      const title = cleanText(doc.title);
      const text = cleanText(doc.body?.innerText || '').slice(0, 500);
      return /404|file not found|page not found/i.test(`${title} ${text}`);
    } catch (_) {
      return false;
    }
  }

  function ignorableRuntimeError(message) {
    return /ResizeObserver loop|AbortError|play\(\) request was interrupted|not allowed by the user agent/i.test(String(message || ''));
  }

  function attachRuntimeGuard(iframe) {
    detachRuntimeGuard();
    try {
      const child = iframe?.contentWindow;
      if (!child) return;
      const onError = event => {
        const message = cleanText(event?.message || event?.error?.message);
        if (!message || ignorableRuntimeError(message)) return;
        console.error?.('[KidscadeGameFrame] game runtime error:', event?.error || message);
        showError({ code:'RUNTIME_ERROR', userMessage:`게임 오류: ${message}` });
      };
      const onReject = event => {
        const message = cleanText(event?.reason?.message || event?.reason);
        if (!message || ignorableRuntimeError(message)) return;
        console.error?.('[KidscadeGameFrame] unhandled game rejection:', event?.reason || message);
        showError({ code:'UNHANDLED_REJECTION', userMessage:`게임 오류: ${message}` });
      };
      child.addEventListener('error', onError);
      child.addEventListener('unhandledrejection', onReject);
      runtimeCleanup = () => {
        try { child.removeEventListener('error', onError); } catch (_) {}
        try { child.removeEventListener('unhandledrejection', onReject); } catch (_) {}
      };
    } catch (_) {}
  }

  function armLoad(iframe) {
    clearTimer();
    timer = root?.setTimeout?.(() => {
      if (status === 'loading') showError({ code:'LOAD_TIMEOUT' });
    }, LOAD_TIMEOUT_MS) || 0;

    iframe.onload = () => {
      if (status !== 'loading' || !current) return;
      if (looksLikeNotFound(iframe)) {
        showError({ code:'NOT_FOUND', userMessage:'게임 파일을 찾지 못했어요. 키즈케이드에서 경로를 다시 확인해야 해요.' });
        return;
      }
      clearTimer();
      status = 'playing';
      iframe.classList.remove('kc-game-frame-hidden');
      hideStage();
      attachRuntimeGuard(iframe);
      root.document?.dispatchEvent?.(new CustomEvent('kidscade:game-frame-playing'));
    };
    iframe.onerror = () => {
      if (status === 'loading') showError({ code:'LOAD_ERROR' });
    };
  }

  function start() {
    if (!current || (status !== 'intro' && status !== 'error')) return false;
    const refs = dom();
    if (!refs.iframe) return false;

    renderLoading();
    status = 'loading';
    try {
      if (!current.activated) {
        current.activated = true;
        current.session = current.onStart?.() || null;
      }
    } catch (error) {
      console.error?.('[KidscadeGameFrame] launch activation failed:', error);
      showError({ code:'START_FAILED' });
      return false;
    }

    if (refs.title && current.startedTitle) refs.title.textContent = current.startedTitle(current.session);
    refs.iframe.classList.add('kc-game-frame-hidden');
    armLoad(refs.iframe);
    refs.iframe.src = current.href;
    return true;
  }

  function reload() {
    if (!current) return false;
    const refs = dom();
    if (!refs.iframe) return false;
    renderLoading();
    status = 'loading';
    refs.iframe.classList.add('kc-game-frame-hidden');
    silenceFrameAudio(refs.iframe, 'reload');
    refs.iframe.src = 'about:blank';
    root?.setTimeout?.(() => {
      if (!current || status !== 'loading') return;
      armLoad(refs.iframe);
      refs.iframe.src = current.href;
    }, 0);
    return true;
  }

  function cancel() {
    if (current?.activated && root?.document) {
      // A failed load may already have activated a session; complete the same
      // cleanup path as the lobby close button instead of leaving it stuck.
      root.document.dispatchEvent(new CustomEvent('kidscade:game-stage-cancel'));
      return true;
    }
    const refs = dom();
    reset();
    refs.modal?.classList.add('hidden');
    if (root?.document?.body) root.document.body.style.overflow = 'auto';
    return true;
  }

  function open(payload = {}) {
    const refs = dom();
    if (!refs.modal || !refs.iframe) return false;
    clearTimer();
    detachRuntimeGuard();
    current = {
      game: payload.game || {},
      href: String(payload.href || ''),
      onStart: typeof payload.onStart === 'function' ? payload.onStart : null,
      startedTitle: typeof payload.startedTitle === 'function' ? payload.startedTitle : null,
      activated: false,
      session: null
    };
    status = 'intro';
    refs.title.textContent = cleanText(payload.titleText || `준비: ${current.game.title || '게임'}`);
    refs.iframe.src = 'about:blank';
    refs.iframe.classList.add('kc-game-frame-hidden');
    renderIntro(payload);
    refs.modal.classList.remove('hidden');
    if (root.document.body) root.document.body.style.overflow = 'hidden';
    return true;
  }

  function reset() {
    const refs = dom();
    clearTimer();
    detachRuntimeGuard();
    silenceFrameAudio(refs.iframe, 'reset');
    status = 'idle';
    current = null;
    if (refs.iframe) {
      refs.iframe.onload = null;
      refs.iframe.onerror = null;
      refs.iframe.src = 'about:blank';
      refs.iframe.classList.remove('kc-game-frame-hidden');
    }
    clearSeasonBoard(refs.stage?.querySelector('.kc-game-season-board'));
    hideStage();
    return true;
  }

  function isPending() {
    return status === 'intro' || status === 'loading';
  }

  function isPlaying() {
    return status === 'playing';
  }

  function getState() {
    return Object.freeze({ status, pending:isPending(), playing:isPlaying(), gameId:current?.game?.id || '' });
  }

  return Object.freeze({
    LOAD_TIMEOUT_MS,
    formatMetadata,
    open,
    start,
    reload,
    showError,
    cancel,
    reset,
    isPending,
    isPlaying,
    getState
  });
});
