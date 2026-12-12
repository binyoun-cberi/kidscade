// Legacy snapshots used a flat list. Current wardrobes store one list per category.
export function cleanAvatarInventory(value) {
  let remaining = 500;
  function clean(items) {
    const ids = [...new Set(items.slice(0, 500)
      .filter(id => typeof id === 'string')
      .map(id => id.trim().slice(0, 100)).filter(Boolean))].slice(0, remaining);
    remaining -= ids.length;
    return ids;
  }
  if (Array.isArray(value)) return clean(value);
  const result = {};
  for (const key of ['skin','hair','top','bottom','head','face','hand','background','aura']) {
    if (Array.isArray(value?.[key])) result[key] = clean(value[key]);
  }
  return result;
}

export function matchesSnapshot(body, loginId, revision) {
  return body?.loginId === loginId && Number.isSafeInteger(body?.revision)
    && body.revision >= 0 && body.revision === Number(revision);
}

// Sync catalog IDs only. Preview images are rebuilt on the device.
export function cleanPixelAvatar(value) {
  if (value?.version !== 3 || typeof value.setId !== 'string' || !value.setId) return null;
  const id = v => typeof v === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(v) ? v : '';
  if (!id(value.setId)) return null;
  const entries = obj => Object.entries(obj || {}).filter(([key]) =>
    /^[a-zA-Z][a-zA-Z0-9_-]{0,48}$/.test(key) && !['constructor','prototype'].includes(key));
  const assetIds = Object.fromEntries(entries(value.assetIds).map(([k,v])=>[k,id(v)]));
  const ownedAssets = Object.fromEntries(entries(value.ownedAssets)
    .filter(([,items])=>Array.isArray(items))
    .map(([k,items])=>[k,[...new Set(items.map(id).filter(Boolean))]]));
  return {
    version:3, setId:value.setId, assetIds, ownedAssets,
    skinColor:/^#[a-f0-9]{6}$/i.test(value.skinColor) ? value.skinColor : '',
    hairColorId:id(value.hairColorId),
    economyVersion:1,
    avatarPurchaseCount:Math.min(1000000,Math.max(0,Math.trunc(Number(value.avatarPurchaseCount)||0)))
  };
}
