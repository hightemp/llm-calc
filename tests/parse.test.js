import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseModelName } from '../docs/js/parse.js';

const B = 1e9;

test('dense sizes from common repo names', () => {
  assert.equal(parseModelName('Qwen/Qwen2.5-7B-Instruct').totalParams, 7 * B);
  assert.equal(parseModelName('meta-llama/Llama-3.1-8B').totalParams, 8 * B);
  assert.equal(parseModelName('meta-llama/Llama-3.1-405B-Instruct').totalParams, 405 * B);
  assert.equal(parseModelName('Qwen/Qwen2.5-0.5B').totalParams, 0.5 * B);
  assert.equal(parseModelName('google/gemma-2-2b-it').totalParams, 2 * B);
  assert.equal(parseModelName('openai/gpt-oss-120b').totalParams, 120 * B);
  assert.equal(parseModelName('unsloth/gemma-3-270m-it').totalParams, 270e6);
  assert.equal(parseModelName('HuggingFaceTB/SmolLM2-135M').totalParams, 135e6);
  assert.equal(parseModelName('moonshotai/Kimi-K2-1T').totalParams, 1e12);
});

test('MoE total/active notation', () => {
  const r = parseModelName('Qwen/Qwen3-30B-A3B');
  assert.equal(r.totalParams, 30 * B);
  assert.equal(r.activeParams, 3 * B);
  const r2 = parseModelName('Qwen/Qwen3-235B-A22B-Instruct-2507');
  assert.equal(r2.totalParams, 235 * B);
  assert.equal(r2.activeParams, 22 * B);
});

test('NxM experts notation', () => {
  const r = parseModelName('mistralai/Mixtral-8x7B-v0.1');
  assert.equal(r.totalParams, 56 * B);
  assert.equal(r.experts, 8);
  assert.equal(r.approx, true);
});

test('active-only notation like 17B-16E', () => {
  const r = parseModelName('meta-llama/Llama-4-Scout-17B-16E-Instruct');
  assert.equal(r.activeParams, 17 * B);
  assert.equal(r.experts, 16);
  assert.equal(r.totalParams, null);
});

test('ignores context-length and version tokens', () => {
  assert.equal(parseModelName('microsoft/Phi-3-mini-4k-instruct'), null);
  assert.equal(parseModelName('deepseek-ai/DeepSeek-V3'), null);
  assert.equal(parseModelName(''), null);
});

test('quantization hints from the name', () => {
  assert.equal(parseModelName('TheBloke/Llama-2-13B-chat-GPTQ').quantHint, 'gptq4');
  assert.equal(parseModelName('Qwen/Qwen2.5-7B-Instruct-AWQ').quantHint, 'awq4');
  assert.equal(parseModelName('Qwen/Qwen2.5-7B-Instruct-GGUF').quantHint, 'Q4_K_M');
  assert.equal(parseModelName('bartowski/Llama-3.1-8B-Q5_K_M').quantHint, 'Q5_K_M');
  assert.equal(parseModelName('neuralmagic/Llama-3.1-8B-FP8').quantHint, 'fp8');
  assert.equal(parseModelName('unsloth/llama-3-8b-bnb-4bit').quantHint, 'nf4');
  assert.equal(parseModelName('Qwen/Qwen2.5-7B').quantHint, null);
});
