import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeModelId, loadModel, searchModels, HF } from '../docs/js/hf.js';
import * as C from './fixtures/configs.js';

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, opts = {}) => {
    calls.push({ url, opts });
    const path = url.replace(HF, '').replace(/\?.*$/, '');
    const r = routes[path];
    if (!r) return { ok: false, status: 404, json: async () => ({ error: 'not found' }) };
    if (typeof r === 'number') return { ok: false, status: r, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => r };
  };
  fn.calls = calls;
  return fn;
}

test('normalizeModelId accepts ids and URLs', () => {
  assert.equal(normalizeModelId(' Qwen/Qwen2.5-7B '), 'Qwen/Qwen2.5-7B');
  assert.equal(normalizeModelId('https://huggingface.co/Qwen/Qwen2.5-7B/tree/main'), 'Qwen/Qwen2.5-7B');
  assert.equal(normalizeModelId('hf.co/meta-llama/Llama-3.1-8B'), 'meta-llama/Llama-3.1-8B');
  assert.equal(normalizeModelId('Qwen2.5-7B'), null);
});

test('loadModel: public dense model, params from safetensors, arch from config', async () => {
  const f = fakeFetch({
    '/api/models/meta-llama/Meta-Llama-3-8B': { id: 'meta-llama/Meta-Llama-3-8B',
      safetensors: { total: 8030261248, parameters: { BF16: 8030261248 } } },
    '/meta-llama/Meta-Llama-3-8B/resolve/main/config.json': C.llama3_8b,
  });
  const m = await loadModel('meta-llama/Meta-Llama-3-8B', { fetchFn: f });
  assert.equal(m.totalParams, 8030261248);
  assert.equal(m.activeParams, 8030261248);
  assert.equal(m.paramsSource, 'safetensors');
  assert.equal(m.arch.layers, 32);
  assert.deepEqual(m.warnings, []);
});

test('loadModel: gated model still gets params, warns about config', async () => {
  const f = fakeFetch({
    '/api/models/meta-llama/Llama-3.1-8B': { id: 'meta-llama/Llama-3.1-8B', gated: 'manual',
      safetensors: { total: 8030261248 } },
    '/meta-llama/Llama-3.1-8B/resolve/main/config.json': 401,
  });
  const m = await loadModel('meta-llama/Llama-3.1-8B', { fetchFn: f });
  assert.equal(m.totalParams, 8030261248);
  assert.equal(m.arch, null);
  assert.ok(m.warnings.includes('gated'));
});

test('loadModel: sends HF token when given', async () => {
  const f = fakeFetch({ '/api/models/a/b': { id: 'a/b', safetensors: { total: 1 } } });
  await loadModel('a/b', { fetchFn: f, token: 'hf_x' });
  assert.equal(f.calls[0].opts.headers.Authorization, 'Bearer hf_x');
});

test('loadModel: GGUF repo uses gguf total and base model config', async () => {
  const f = fakeFetch({
    '/api/models/x/Llama-3-8B-GGUF': { id: 'x/Llama-3-8B-GGUF',
      gguf: { total: 8030261248, context_length: 8192 },
      cardData: { base_model: 'meta-llama/Meta-Llama-3-8B' } },
    '/meta-llama/Meta-Llama-3-8B/resolve/main/config.json': C.llama3_8b,
  });
  const m = await loadModel('x/Llama-3-8B-GGUF', { fetchFn: f });
  assert.equal(m.totalParams, 8030261248);
  assert.equal(m.paramsSource, 'gguf');
  assert.equal(m.baseModel, 'meta-llama/Meta-Llama-3-8B');
  assert.equal(m.arch.kvHeads, 8);
  assert.equal(m.quantHint, 'Q4_K_M');
});

test('loadModel: MoE active params from name, else from config ratio', async () => {
  const f = fakeFetch({
    '/api/models/Qwen/Qwen3-30B-A3B': { id: 'Qwen/Qwen3-30B-A3B', safetensors: { total: 30532122624 } },
    '/Qwen/Qwen3-30B-A3B/resolve/main/config.json': C.qwen3_30b_a3b,
    '/api/models/mistralai/Mixtral-8x7B-v0.1': { id: 'mistralai/Mixtral-8x7B-v0.1', safetensors: { total: 46702792704 } },
    '/mistralai/Mixtral-8x7B-v0.1/resolve/main/config.json': C.mixtral_8x7b,
  });
  const q = await loadModel('Qwen/Qwen3-30B-A3B', { fetchFn: f });
  assert.equal(q.activeParams, 3e9);
  const mx = await loadModel('mistralai/Mixtral-8x7B-v0.1', { fetchFn: f });
  assert.ok(mx.activeParams > 12.5e9 && mx.activeParams < 13.2e9);
});

test('loadModel: no safetensors -> estimate from config; quant from quantization_config', async () => {
  const f = fakeFetch({
    '/api/models/o/m-AWQ': { id: 'o/m-AWQ' },
    '/o/m-AWQ/resolve/main/config.json': { ...C.llama3_8b, quantization_config: { quant_method: 'awq', bits: 4 } },
  });
  const m = await loadModel('o/m-AWQ', { fetchFn: f });
  assert.equal(m.paramsSource, 'config');
  assert.ok(Math.abs(m.totalParams - 8.03e9) / 8.03e9 < 0.01);
  assert.equal(m.quantHint, 'awq4');
});

test('loadModel: falls back to name when nothing else is available', async () => {
  const f = fakeFetch({ '/api/models/o/Some-13B-chat': { id: 'o/Some-13B-chat' } });
  const m = await loadModel('o/Some-13B-chat', { fetchFn: f });
  assert.equal(m.totalParams, 13e9);
  assert.equal(m.paramsSource, 'name');
});

test('loadModel: unknown repo throws not_found', async () => {
  await assert.rejects(loadModel('no/such', { fetchFn: fakeFetch({}) }), /not_found/);
});

test('searchModels returns ids', async () => {
  const f = fakeFetch({ '/api/models': [{ id: 'Qwen/Qwen2.5-7B', downloads: 5 }] });
  const r = await searchModels('qwen', { fetchFn: f });
  assert.deepEqual(r.map((x) => x.id), ['Qwen/Qwen2.5-7B']);
  assert.match(f.calls[0].url, /search=qwen/);
});
