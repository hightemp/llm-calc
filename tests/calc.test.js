import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  archFromConfig, estimateParams, kvCacheBytes, weightsBytes, QUANTS, KV_DTYPES, GiB,
} from '../docs/js/calc.js';
import * as C from './fixtures/configs.js';

const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) / expected <= tol,
    `${msg ?? ''} expected ≈${expected}, got ${actual}`);

test('archFromConfig reads llama-style config', () => {
  const a = archFromConfig(C.llama3_8b);
  assert.equal(a.layers, 32);
  assert.equal(a.kvHeads, 8);
  assert.equal(a.headDim, 128);
  assert.equal(a.maxCtx, 8192);
  assert.equal(a.moe, null);
});

test('archFromConfig unwraps text_config of multimodal models', () => {
  const a = archFromConfig(C.gemma3_27b);
  assert.equal(a.layers, 62);
  assert.equal(a.headDim, 128);
});

test('estimateParams: dense llama 3 8B', () => {
  const p = estimateParams(archFromConfig(C.llama3_8b));
  near(p.total, 8.03e9, 0.01);
  assert.equal(p.active, p.total);
});

test('estimateParams: MoE Qwen3-30B-A3B', () => {
  const p = estimateParams(archFromConfig(C.qwen3_30b_a3b));
  near(p.total, 30.53e9, 0.01, 'total');
  near(p.active, 3.35e9, 0.03, 'active');
});

test('estimateParams: Mixtral 8x7B', () => {
  const p = estimateParams(archFromConfig(C.mixtral_8x7b));
  near(p.total, 46.7e9, 0.01, 'total');
  near(p.active, 12.9e9, 0.02, 'active');
});

test('estimateParams: DeepSeek-V3 (MLA + shared experts + dense first layers)', () => {
  const p = estimateParams(archFromConfig(C.deepseek_v3));
  near(p.total, 671e9, 0.02, 'total');
  near(p.active, 37e9, 0.05, 'active');
});

test('KV cache: llama 3 8B, 8k ctx, fp16 = 1 GiB', () => {
  const a = archFromConfig(C.llama3_8b);
  assert.equal(kvCacheBytes(a, { ctx: 8192, batch: 1, bytes: 2 }), 1 * GiB);
  assert.equal(kvCacheBytes(a, { ctx: 8192, batch: 4, bytes: 1 }), 2 * GiB);
});

test('KV cache: MLA stores compressed latent only', () => {
  const a = archFromConfig(C.deepseek_v3);
  // 61 layers * (512 + 64) * ctx * bytes
  assert.equal(kvCacheBytes(a, { ctx: 1000, batch: 1, bytes: 2 }), 61 * 576 * 1000 * 2);
});

test('KV cache: sliding-window layers are capped at the window', () => {
  const a = archFromConfig(C.gpt_oss_20b);
  const perTok = 2 * 8 * 64 * 2; // K+V * kvHeads * headDim * bytes, per layer
  const expected = 12 * perTok * 32768 + 12 * perTok * 128;
  assert.equal(kvCacheBytes(a, { ctx: 32768, batch: 1, bytes: 2 }), expected);

  const g = archFromConfig(C.gemma3_27b); // 5 local : 1 global
  assert.equal(g.swaLayers, 62 - Math.floor(62 / 6));
});

test('KV cache: hybrid linear-attention models count only full-attention layers', () => {
  const a = archFromConfig(C.qwen3_next);
  assert.equal(a.kvLayers, 12);
  assert.equal(kvCacheBytes(a, { ctx: 100, batch: 1, bytes: 2 }), 12 * 2 * 2 * 256 * 100 * 2);
});

test('weightsBytes uses bits-per-weight', () => {
  assert.equal(weightsBytes(1e9, 16), 2e9);
  assert.equal(weightsBytes(1e9, 4), 0.5e9);
  const q4 = QUANTS.find((q) => q.id === 'Q4_K_M');
  assert.ok(q4.bpw > 4.5 && q4.bpw < 5);
  assert.ok(KV_DTYPES.find((k) => k.id === 'fp16').bytes === 2);
});

test('guessArch gives a plausible llama-like shape by size', async () => {
  const { guessArch } = await import('../docs/js/calc.js');
  const a = guessArch(8e9);
  assert.equal(a.guessed, true);
  assert.equal(a.layers, 32);
  assert.equal(kvCacheBytes(a, { ctx: 8192, batch: 1, bytes: 2 }), 1 * GiB);
  assert.ok(guessArch(70e9).layers > guessArch(8e9).layers);
  assert.ok(guessArch(0.5e9).layers <= 24);
});
