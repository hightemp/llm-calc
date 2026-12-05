// Sorting of GPU table rows ({gpu, fit, speed}). Rows with a missing value always go last.

/** Default direction when a column is first clicked. */
export const SORT_KEYS = {
  name: 'asc',
  vram: 'desc',
  need: 'asc',
  load: 'asc',
  decode: 'desc',
  prefill: 'desc',
};

const VALUE = {
  vram: (r) => r.gpu.vram,
  load: (r) => r.fit.perGpuGiB / r.fit.usableGiB,
  decode: (r) => r.speed?.decode ?? null,
  prefill: (r) => r.speed?.prefill ?? null,
};

const byName = (a, b) => a.gpu.vendor.localeCompare(b.gpu.vendor)
  || a.gpu.name.localeCompare(b.gpu.name, 'en', { numeric: true });

function byNeed(a, b) {
  return a.fit.count - b.fit.count
    || a.gpu.vram * a.fit.count - b.gpu.vram * b.fit.count
    || (b.speed?.decode ?? 0) - (a.speed?.decode ?? 0);
}

export function sortGpuRows(rows, key = 'need', dir = SORT_KEYS[key] ?? 'asc') {
  const sign = dir === 'desc' ? -1 : 1;
  const missing = (r) => (key === 'need' ? r.fit.count == null : key in VALUE && VALUE[key](r) == null);
  const present = rows.filter((r) => !missing(r));
  const absent = rows.filter(missing);

  let cmp;
  if (key === 'name') cmp = byName;
  else if (key === 'need') cmp = byNeed;
  else cmp = (a, b) => VALUE[key](a) - VALUE[key](b) || byName(a, b) * sign;

  present.sort((a, b) => sign * cmp(a, b));
  absent.sort(byName);
  return [...present, ...absent];
}
