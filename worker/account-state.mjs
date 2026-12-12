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
