import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GPUS, VENDORS, fitGpu, estimateSpeed } from '../docs/js/gpus.js';
import { GiB } from '../docs/js/calc.js';

const gpu = (id) => GPUS.find((g) => g.id === id);

test('GPU database entries are well-formed and unique', () => {
  const ids = new Set();
  for (const g of GPUS) {
    assert.ok(!ids.has(g.id), `duplicate ${g.id}`);
    ids.add(g.id);
    assert.ok(VENDORS[g.vendor], `vendor ${g.vendor} of ${g.id}`);
    assert.ok(['consumer', 'workstation', 'datacenter', 'unified'].includes(g.segment), g.id);
    assert.ok(g.vram > 0 && g.bw > 0 && g.tflops > 0, g.id);
  }
  assert.ok(GPUS.length > 80);
  for (const id of ['rtx-4090', 'rtx-5090', 'h100-sxm', 'mi300x', 'm3-ultra-512', 'arc-b580']) {
    assert.ok(gpu(id), id);
  }
});

test('GPU database includes 2025–2026 hardware', () => {
  const expected = [
    'rtx-5050', 'rtx-pro-2000-bw', 'rtx-pro-4500-bw', 'rtx-pro-5000-bw-72', 'rtx-pro-6000-bw-maxq',
    'dgx-station-gb300', 'jetson-agx-thor', 'gb200', 'rubin',
    'rx-9050', 'rx-9060-xt-8', 'rx-9070-gre', 'mi350x', 'mi455x', 'ryzen-ai-max-495-192',
    'm5-pro-64', 'm5-max-36', 'm5-max-128', 'm5-ultra-256', 'm5-ultra-512', 'm6-32',
    'arc-pro-b65', 'arc-pro-b70',
  ];
  for (const id of expected) assert.ok(gpu(id), id);
});

test('verified specs of selected GPUs', () => {
  const spec = (id, vram, bw) => {
    assert.equal(gpu(id).vram, vram, `${id} vram`);
    assert.equal(gpu(id).bw, bw, `${id} bw`);
  };
  spec('rx-9060-xt-16', 16, 320);
  spec('m5-ultra-512', 512, 1228);
  spec('m5-max-36', 36, 460);
  spec('m5-pro-64', 64, 307);
  spec('arc-pro-b70', 32, 608);
  spec('mi355x', 288, 8000);
  spec('jetson-agx-thor', 128, 273);
  spec('dgx-station-gb300', 252, 7100);
});

test('preliminary entries are flagged', () => {
  assert.equal(gpu('rubin').prelim, true);
  assert.equal(gpu('mi455x').prelim, true);
  assert.ok(!gpu('rtx-4090').prelim);
});

test('fitGpu: 8B FP16 fits on a single RTX 4090', () => {
  const r = fitGpu({ weights: 16e9, kv: 1 * GiB, overheadGiB: 1 }, gpu('rtx-4090'));
  assert.equal(r.count, 1);
  assert.ok(r.perGpuGiB > 15 && r.perGpuGiB < 24);
});

test('fitGpu: 70B FP16 needs several cards', () => {
  const need = { weights: 140e9, kv: 2 * GiB, overheadGiB: 1 };
  assert.equal(fitGpu(need, gpu('rtx-4090')).count, 6);
  assert.equal(fitGpu(need, gpu('h100-sxm')).count, 2);
  assert.equal(fitGpu(need, gpu('rtx-3060-12'), { maxGpus: 8 }).count, null);
});

test('fitGpu: unified memory uses only a fraction and never multiplies', () => {
  const m = gpu('m4-max-128');
  const r = fitGpu({ weights: 140e9, kv: 0, overheadGiB: 0 }, m, { unifiedFraction: 0.75 });
  assert.equal(r.count, null);
  assert.equal(r.usableGiB, 96);
  const ok = fitGpu({ weights: 40e9, kv: 0, overheadGiB: 0 }, m, { unifiedFraction: 0.75 });
  assert.equal(ok.count, 1);
});

test('estimateSpeed: decode is memory-bandwidth bound', () => {
  const g = gpu('rtx-4090');
  const s = estimateSpeed({ activeParams: 8e9, bpw: 4.85, kvBytesPerSeq: 0, batch: 1 }, g, 1,
    { efficiency: 0.6 });
  const expected = (g.bw * 1e9 * 0.6) / (8e9 * 4.85 / 8);
  assert.ok(Math.abs(s.decode - expected) < 1e-6);
  assert.ok(s.prefill > s.decode);
});

test('estimateSpeed: tensor parallel scales bandwidth, KV reads slow decode', () => {
  const g = gpu('rtx-3090');
  const base = { activeParams: 70e9, bpw: 4.85, kvBytesPerSeq: 0, batch: 1 };
  const one = estimateSpeed(base, g, 1, { efficiency: 0.6, tpScaling: 0.85 }).decode;
  const two = estimateSpeed(base, g, 2, { efficiency: 0.6, tpScaling: 0.85 }).decode;
  assert.ok(Math.abs(two / one - 1.7) < 1e-9);
  const withKv = estimateSpeed({ ...base, kvBytesPerSeq: 10e9 }, g, 1, { efficiency: 0.6 }).decode;
  assert.ok(withKv < one);
});
