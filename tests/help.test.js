import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HELP, helpSection } from '../docs/js/help.js';

const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
const ids = (lang) => HELP[lang].map((s) => s.id);
const text = (lang) => HELP[lang].map((s) => s.html).join('\n');

test('ru and en have the same sections in the same order', () => {
  assert.ok(HELP.ru.length >= 8);
  assert.deepEqual(ids('ru'), ids('en'));
  assert.equal(new Set(ids('ru')).size, HELP.ru.length, 'ids are unique');
});

test('every section has a title and non-trivial body', () => {
  for (const lang of ['ru', 'en']) {
    for (const s of HELP[lang]) {
      assert.ok(s.title && s.title.length > 2, `${lang}/${s.id} title`);
      assert.ok(s.html.length > 200, `${lang}/${s.id} body`);
    }
  }
});

test('section html has balanced tags', () => {
  const voids = new Set(['br', 'hr', 'img', 'wbr']);
  for (const lang of ['ru', 'en']) {
    for (const s of HELP[lang]) {
      const stack = [];
      for (const [, close, tag] of s.html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g)) {
        if (voids.has(tag)) continue;
        if (!close) stack.push(tag);
        else assert.equal(stack.pop(), tag, `${lang}/${s.id}: </${tag}>`);
      }
      assert.deepEqual(stack, [], `${lang}/${s.id}: unclosed ${stack}`);
    }
  }
});

test('every data-help link in index.html points to an existing section', () => {
  const refs = [...html.matchAll(/data-help="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 6, 'settings carry help links');
  for (const r of refs) assert.ok(ids('ru').includes(r), `missing section ${r}`);
});

test('help explains every setting field', () => {
  // i18n labels of all controls in the settings panel
  const fields = {
    ru: ['HF токен', 'Всего параметров', 'Активных параметров', 'Слоёв', 'KV-голов', 'Размер головы',
      'Квантизация', 'Контекст', 'Параллельных запросов', 'Тип KV-кэша', 'Накладные расходы',
      'Максимум GPU', 'общей памяти', 'Эффективность'],
    en: ['HF token', 'Total parameters', 'Active parameters', 'Layers', 'KV heads', 'Head dim',
      'quantization', 'Context', 'Concurrent requests', 'KV cache type', 'Overhead',
      'Max GPUs', 'Unified memory', 'efficiency'],
  };
  for (const lang of ['ru', 'en']) {
    const body = text(lang).toLowerCase();
    for (const f of fields[lang]) assert.ok(body.includes(f.toLowerCase()), `${lang}: ${f}`);
  }
});

test('beginner topics are covered', () => {
  for (const id of ['start', 'quant', 'speed', 'tools', 'glossary', 'faq']) {
    assert.ok(ids('en').includes(id), id);
  }
  for (const q of ['Q4_K_M', 'AWQ', 'FP8', 'MXFP4', 'Ollama', 'vLLM', 'MLX']) {
    assert.ok(text('en').includes(q) && text('ru').includes(q), q);
  }
});

test('helpSection falls back to the first section', () => {
  assert.equal(helpSection('ru', 'quant').id, 'quant');
  assert.equal(helpSection('en', 'nope').id, HELP.en[0].id);
  assert.equal(helpSection('xx', 'quant').title, HELP.en.find((s) => s.id === 'quant').title);
});
