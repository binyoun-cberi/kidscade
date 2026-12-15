((factory) => {
  const root = typeof window !== 'undefined' ? window : null;
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KidscadeShopUI = Object.freeze(api);
})(root => {
  'use strict';

  function create(options = {}) {
    const doc = options.document || root?.document;
    const storage = options.localStorage || root?.localStorage;
    const shopState = options.shopState || root?.KidscadeShopState || null;
    const shopDB = options.shopDB || {};
    let activeTab = String(options.initialTab || 'land');
    let bound = false;
    let unsubscribe = null;

    const mirrorState = () => options.getMirrors?.() || { inventory:{}, equipped:{} };
    const syncMirrors = state => {
      options.syncMirrors?.(state);
      return state;
    };

    function owns(category, item) {
      const id = String(item?.id || '');
      if (!id) return false;
      if (shopState?.owns) return shopState.owns(category, id);
      const inventory = mirrorState().inventory || {};
      return Array.isArray(inventory[category]) && inventory[category].includes(id);
    }

    function getEquipped(category) {
      if (shopState?.getEquipped) return shopState.getEquipped(category);
      return mirrorState().equipped?.[category] || '';
    }

    function buy(category, item) {
      if (!item) return { ok:false, reason:'invalid-item' };
      if (category === 'reward') {
        options.claimDailyReward?.(item);
        return { ok:true, reason:'daily-reward' };
      }
      if (owns(category, item)) {
        options.showToast?.('이미 가지고 있는 꾸미기예요.');
        return { ok:false, reason:'owned' };
      }
      return { ok:false, reason:'retired' };
    }

    function equip(category, item) {
      if (!item) return { ok:false, reason:'invalid-item' };
      options.playSound?.('click');
      if (shopState?.equip) {
        const result = shopState.equip(category, item.id, { source:'equip' });
        if (!result?.ok) return result || { ok:false, reason:'equip-failed' };
        syncMirrors(result);
      } else {
        const state = mirrorState();
        const equipped = state.equipped || {};
        equipped[category] = item.id;
        try { storage?.setItem?.('kidscade_equipped', JSON.stringify(equipped)); } catch (_) {}
        syncMirrors({ inventory:state.inventory || {}, equipped });
      }
      options.showToast?.(`${item.name} 적용 완료!`);
      applyEquipped();
      return { ok:true };
    }

    function syncTabs() {
      doc?.querySelectorAll?.('.shop-tab')?.forEach?.(tab => {
        tab.classList.toggle('active', tab.getAttribute('data-tab') === activeTab);
      });
    }

    function openTab(tab, config = {}) {
      activeTab = String(tab || 'land');
      syncTabs();
      if (config.sound !== false) options.playSound?.('open');
      if (config.open !== false) doc?.getElementById?.('shop-modal')?.classList?.remove?.('hidden');
      render();
      return activeTab;
    }

    function render() {
      const container = doc?.getElementById?.('shop-items-container');
      if (!container) return false;
      container.innerHTML = '';

      const items = Array.isArray(shopDB[activeTab]) ? shopDB[activeTab] : [];
      const todayClaimed = Boolean(options.isDailyRewardClaimed?.());
      items.forEach(item => {
        const el = doc.createElement('div');
        const owned = activeTab !== 'reward' && owns(activeTab, item);
        const equippedNow = activeTab !== 'reward' && getEquipped(activeTab) === item.id;
        el.className = `shop-item ${owned ? 'owned' : ''}`;
        if (activeTab !== 'reward' && !owned) return;
        const priceText = owned ? '보유 중' : '하루 1개 선택';
        el.innerHTML = `<div class="item-icon">${item.icon || '✨'}</div><div class="item-name">${item.name}</div><div class="item-desc">${item.desc}</div><div class="item-stock">${priceText}</div>`;

        const btn = doc.createElement('button');
        if (activeTab === 'reward') {
          btn.className = todayClaimed ? 'item-btn btn-equipped' : 'item-btn btn-buy';
          btn.innerText = todayClaimed ? '오늘 선택 완료' : '오늘 보상 받기';
          btn.disabled = todayClaimed;
          btn.onclick = () => options.claimDailyReward?.(item);
        } else if (equippedNow) {
          btn.className = 'item-btn btn-equipped';
          btn.innerText = '적용 중';
          btn.disabled = true;
        } else {
          btn.className = 'item-btn btn-equip';
          btn.innerText = '적용하기';
          btn.onclick = () => equip(activeTab, item);
        }
        el.appendChild(btn);
        container.appendChild(el);
      });
      return true;
    }

    function applyEquipped() {
      const badgeItems = Array.isArray(shopDB.badge) ? shopDB.badge : [];
      const badge = badgeItems.find(item => item.id === getEquipped('badge')) || badgeItems[0];
      if (badge) {
        const emoji = doc?.getElementById?.('profile-emoji');
        const prefix = doc?.getElementById?.('profile-prefix');
        const noun = doc?.getElementById?.('profile-noun');
        if (emoji) emoji.innerText = badge.icon || '🐣';
        if (prefix) prefix.innerText = badge.prefix || '신입생';
        if (noun) noun.innerText = badge.noun || '게이머';
      }

      doc?.body?.classList?.remove?.('theme-hacker', 'theme-princess', 'theme-space');
      for (const category of ['card','land']) {
        for (const item of Array.isArray(shopDB[category]) ? shopDB[category] : []) {
          if (item.className) doc?.body?.classList?.remove?.(item.className);
        }
        const selected = (shopDB[category] || []).find(item => item.id === getEquipped(category));
        if (selected?.className) doc?.body?.classList?.add?.(selected.className);
      }

      render();
      options.updatePetUI?.();
      return true;
    }

    function bind() {
      if (bound) return false;
      bound = true;

      doc?.querySelectorAll?.('.shop-tab')?.forEach?.(tab => {
        if (tab.dataset.kcShopBound === '1') return;
        tab.dataset.kcShopBound = '1';
        tab.addEventListener('click', () => {
          options.playSound?.('click');
          activeTab = tab.getAttribute('data-tab') || 'land';
          syncTabs();
          render();
        });
      });

      if (shopState?.subscribe) {
        unsubscribe = shopState.subscribe(detail => {
          syncMirrors(detail);
          applyEquipped();
        }, { immediate:false });
      }

      syncTabs();
      return true;
    }

    function destroy() {
      unsubscribe?.();
      unsubscribe = null;
    }

    return Object.freeze({
      bind,
      destroy,
      render,
      applyEquipped,
      openTab,
      buy,
      equip,
      owns,
      getEquipped,
      syncMirrors,
      getActiveTab: () => activeTab
    });
  }

  return Object.freeze({ create });
});
