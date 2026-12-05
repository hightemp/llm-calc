import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortGpuRows, SORT_KEYS } from '../docs/js/sort.js';

const row = (name, vram, count, decode, prefill, perGpu = 10, usable = vram, vendor = 'nvidia') => ({
  gpu: { name, vram, vendor },
  fit: { count, perGpuGiB: perGpu, usableGiB: usable },
  speed: decode == null ? null : { decode, prefill },
});

const rows = [
  row('RTX 4090', 24, 1, 120, 9000, 20, 24),
  row('RTX 3060 12GB', 12, null, null, null, 30, 12),
  row('H100 SXM', 80, 1, 200, 60000, 20, 80),
  row('RTX 3090', 24, 2, 150, 8000, 15, 24),
];
const names = (r) => r.map((x) => x.gpu.name);

test('every key has a default direction', () => {
  for (const k of ['name', 'vram', 'need', 'load', 'decode', 'prefill']) {
    assert.ok(['asc', 'desc'].includes(SORT_KEYS[k]), k);
  }
});

test('sort by decode desc/asc keeps rows without speed last', () => {
  assert.deepEqual(names(sortGpuRows(rows, 'decode', 'desc')), ['H100 SXM', 'RTX 3090', 'RTX 4090', 'RTX 3060 12GB']);
  assert.deepEqual(names(sortGpuRows(rows, 'decode', 'asc')), ['RTX 4090', 'RTX 3090', 'H100 SXM', 'RTX 3060 12GB']);
});

test('sort by need: fewer cards first, then cheaper total memory; non-fitting last', () => {
  assert.deepEqual(names(sortGpuRows(rows, 'need', 'asc')), ['RTX 4090', 'H100 SXM', 'RTX 3090', 'RTX 3060 12GB']);
  assert.equal(names(sortGpuRows(rows, 'need', 'desc')).at(-1), 'RTX 3060 12GB');
});

test('sort by name is natural (numeric aware)', () => {
  assert.deepEqual(names(sortGpuRows(rows, 'name', 'asc')), ['H100 SXM', 'RTX 3060 12GB', 'RTX 3090', 'RTX 4090']);
});

test('sort by vram and load', () => {
  assert.equal(names(sortGpuRows(rows, 'vram', 'desc'))[0], 'H100 SXM');
  assert.equal(names(sortGpuRows(rows, 'load', 'asc'))[0], 'H100 SXM'); // 20/80
  assert.equal(names(sortGpuRows(rows, 'load', 'desc'))[0], 'RTX 3060 12GB'); // 30/12
});

test('does not mutate input', () => {
  const copy = [...rows];
  sortGpuRows(rows, 'vram', 'asc');
  assert.deepEqual(rows, copy);
});
