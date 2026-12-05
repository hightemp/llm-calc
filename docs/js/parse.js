// Parse parameter counts and quantization hints out of a model name,
// e.g. "Qwen/Qwen3-30B-A3B", "Mixtral-8x7B", "Llama-2-13B-GPTQ".

const UNIT = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };
const NUM = '(\\d+(?:\\.\\d+)?)';
// size token must not be glued to letters/digits on the left (so "v0.1", "4k" don't match)
const L = '(?:^|[^a-z0-9.])';
const R = '(?=$|[^a-z0-9])';

function toParams(num, unit) {
  return Math.round(parseFloat(num) * UNIT[unit.toLowerCase()]);
}

const GGUF_QUANTS = [
  'IQ1_S', 'IQ1_M', 'IQ2_XXS', 'IQ2_XS', 'IQ2_S', 'IQ2_M', 'IQ3_XXS', 'IQ3_XS', 'IQ3_S', 'IQ3_M',
  'IQ4_XS', 'IQ4_NL', 'Q2_K', 'Q3_K_S', 'Q3_K_M', 'Q3_K_L', 'Q4_0', 'Q4_K_S', 'Q4_K_M',
  'Q5_0', 'Q5_K_S', 'Q5_K_M', 'Q6_K', 'Q8_0',
];

export function detectQuant(name) {
  const s = String(name || '');
  const up = s.toUpperCase();
  // longest match first so Q4_K_M wins over Q4_K_S etc.
  for (const q of [...GGUF_QUANTS].sort((a, b) => b.length - a.length)) {
    if (new RegExp(`(^|[^A-Z0-9])${q}($|[^A-Z0-9])`).test(up)) return q;
  }
  if (/GGUF/.test(up)) return 'Q4_K_M';
  if (/AWQ/.test(up)) return 'awq4';
  if (/GPTQ/.test(up)) return /(INT8|8BIT|W8A16)/.test(up) ? 'gptq8' : 'gptq4';
  if (/MXFP4/.test(up)) return 'mxfp4';
  if (/NVFP4/.test(up)) return 'nvfp4';
  if (/(^|[^A-Z0-9])FP8($|[^A-Z0-9])/.test(up)) return 'fp8';
  if (/(BNB-4BIT|4BIT|INT4|NF4)/.test(up)) return 'nf4';
  if (/(8BIT|INT8|W8A8)/.test(up)) return 'int8';
  return null;
}

/**
 * @returns {null | {totalParams:number|null, activeParams:number|null,
 *   experts:number|null, approx:boolean, quantHint:string|null}}
 */
export function parseModelName(input) {
  const full = String(input || '').trim();
  if (!full) return null;
  const name = full.split('/').pop().toLowerCase();
  const quantHint = detectQuant(full);
  let m;

  // 30B-A3B (total / active)
  m = name.match(new RegExp(`${L}${NUM}([mbt])[-_]a${NUM}([mb])${R}`));
  if (m) {
    return { totalParams: toParams(m[1], m[2]), activeParams: toParams(m[3], m[4]),
      experts: null, approx: false, quantHint };
  }
  // 8x7B (experts x size) — real total is lower because attention is shared
  m = name.match(new RegExp(`${L}(\\d+)x${NUM}([mb])${R}`));
  if (m) {
    const experts = parseInt(m[1], 10);
    return { totalParams: experts * toParams(m[2], m[3]), activeParams: null,
      experts, approx: true, quantHint };
  }
  // 17B-16E (active size, number of experts; total unknown)
  m = name.match(new RegExp(`${L}${NUM}([mb])[-_](\\d+)e${R}`));
  if (m) {
    return { totalParams: null, activeParams: toParams(m[1], m[2]),
      experts: parseInt(m[3], 10), approx: true, quantHint };
  }
  // plain 7B / 270M / 1T, optional "E" prefix (gemma-3n-E4B = effective params)
  m = name.match(new RegExp(`${L}e?${NUM}([mbt])${R}`));
  if (m) {
    return { totalParams: toParams(m[1], m[2]), activeParams: null,
      experts: null, approx: false, quantHint };
  }
  return null;
}
