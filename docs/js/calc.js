// Memory math: weights, KV cache, parameter estimation from config.json.

export const GiB = 1024 ** 3;

// bits per weight (effective, incl. scales/zero-points). GGUF numbers follow llama.cpp's
// measured file sizes; AWQ/GPTQ assume group size 128.
export const QUANTS = [
  { id: 'fp32', label: 'FP32', bpw: 32, group: 'float' },
  { id: 'bf16', label: 'BF16 / FP16', bpw: 16, group: 'float' },
  { id: 'fp8', label: 'FP8', bpw: 8, group: 'float' },
  { id: 'int8', label: 'INT8 (bnb / W8A8)', bpw: 8, group: 'float' },
  { id: 'gptq8', label: 'GPTQ 8-bit', bpw: 8.25, group: 'gpu' },
  { id: 'awq4', label: 'AWQ 4-bit', bpw: 4.25, group: 'gpu' },
  { id: 'gptq4', label: 'GPTQ 4-bit', bpw: 4.25, group: 'gpu' },
  { id: 'nf4', label: 'bnb NF4 4-bit', bpw: 4.5, group: 'gpu' },
  { id: 'mxfp4', label: 'MXFP4', bpw: 4.25, group: 'gpu' },
  { id: 'nvfp4', label: 'NVFP4', bpw: 4.5, group: 'gpu' },
  { id: 'Q8_0', label: 'GGUF Q8_0', bpw: 8.5, group: 'gguf' },
  { id: 'Q6_K', label: 'GGUF Q6_K', bpw: 6.56, group: 'gguf' },
  { id: 'Q5_K_M', label: 'GGUF Q5_K_M', bpw: 5.69, group: 'gguf' },
  { id: 'Q5_K_S', label: 'GGUF Q5_K_S', bpw: 5.54, group: 'gguf' },
  { id: 'Q5_0', label: 'GGUF Q5_0', bpw: 5.54, group: 'gguf' },
  { id: 'Q4_K_M', label: 'GGUF Q4_K_M', bpw: 4.85, group: 'gguf' },
  { id: 'Q4_K_S', label: 'GGUF Q4_K_S', bpw: 4.58, group: 'gguf' },
  { id: 'Q4_0', label: 'GGUF Q4_0', bpw: 4.55, group: 'gguf' },
  { id: 'IQ4_NL', label: 'GGUF IQ4_NL', bpw: 4.5, group: 'gguf' },
  { id: 'IQ4_XS', label: 'GGUF IQ4_XS', bpw: 4.25, group: 'gguf' },
  { id: 'Q3_K_L', label: 'GGUF Q3_K_L', bpw: 4.27, group: 'gguf' },
  { id: 'Q3_K_M', label: 'GGUF Q3_K_M', bpw: 3.91, group: 'gguf' },
  { id: 'Q3_K_S', label: 'GGUF Q3_K_S', bpw: 3.5, group: 'gguf' },
  { id: 'IQ3_M', label: 'GGUF IQ3_M', bpw: 3.66, group: 'gguf' },
  { id: 'IQ3_XS', label: 'GGUF IQ3_XS', bpw: 3.3, group: 'gguf' },
  { id: 'IQ3_XXS', label: 'GGUF IQ3_XXS', bpw: 3.06, group: 'gguf' },
  { id: 'Q2_K', label: 'GGUF Q2_K', bpw: 3.35, group: 'gguf' },
  { id: 'IQ2_M', label: 'GGUF IQ2_M', bpw: 2.7, group: 'gguf' },
  { id: 'IQ2_XS', label: 'GGUF IQ2_XS', bpw: 2.31, group: 'gguf' },
  { id: 'IQ2_XXS', label: 'GGUF IQ2_XXS', bpw: 2.06, group: 'gguf' },
  { id: 'IQ1_M', label: 'GGUF IQ1_M', bpw: 1.75, group: 'gguf' },
  { id: 'IQ1_S', label: 'GGUF IQ1_S', bpw: 1.56, group: 'gguf' },
];

export const KV_DTYPES = [
  { id: 'fp16', label: 'FP16 / BF16', bytes: 2 },
  { id: 'fp8', label: 'FP8 / Q8_0', bytes: 1.0625 },
  { id: 'q4', label: 'Q4_0', bytes: 0.5625 },
];

export const quantById = (id) => QUANTS.find((q) => q.id === id);

const pick = (obj, ...keys) => {
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  return undefined;
};

/** Normalise a HF config.json into the fields the calculator needs. */
export function archFromConfig(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const c = { ...raw, ...(raw.text_config || raw.llm_config || raw.language_config || {}) };

  const layers = pick(c, 'num_hidden_layers', 'n_layer', 'num_layers', 'n_layers');
  const hidden = pick(c, 'hidden_size', 'n_embd', 'd_model', 'dim');
  const heads = pick(c, 'num_attention_heads', 'n_head', 'n_heads');
  if (!layers || !hidden || !heads) return null;

  let kvHeads = pick(c, 'num_key_value_heads', 'n_kv_heads', 'num_kv_heads', 'n_head_kv');
  if (kvHeads === undefined) kvHeads = c.multi_query ? 1 : heads;
  const headDim = pick(c, 'head_dim', 'kv_channels') ?? Math.round(hidden / heads);

  // MoE
  const experts = pick(c, 'num_experts', 'num_local_experts', 'n_routed_experts', 'moe_num_experts');
  const topk = pick(c, 'num_experts_per_tok', 'experts_per_token', 'moe_top_k', 'num_selected_experts');
  let moe = null;
  if (experts && experts > 1 && topk) {
    const moeInter = pick(c, 'moe_intermediate_size', 'expert_intermediate_size') ?? c.intermediate_size;
    let sharedInter = 0;
    if (c.n_shared_experts) sharedInter = c.n_shared_experts * moeInter;
    else if (c.shared_expert_intermediate_size) sharedInter = c.shared_expert_intermediate_size;
    moe = {
      experts, topk, moeInter, sharedInter,
      firstDense: c.first_k_dense_replace ?? 0,
    };
  }

  // MLA (DeepSeek V2/V3, Kimi K2, ...)
  const mla = c.kv_lora_rank ? {
    kvLoraRank: c.kv_lora_rank,
    ropeDim: c.qk_rope_head_dim ?? 64,
    nopeDim: c.qk_nope_head_dim ?? 128,
    vDim: c.v_head_dim ?? 128,
    qLoraRank: c.q_lora_rank ?? null,
  } : null;

  // which layers keep a KV cache, and which of those are sliding-window
  let kvLayers = layers;
  let swaLayers = 0;
  const swaWindow = c.sliding_window || 0;
  if (Array.isArray(c.layer_types)) {
    const full = c.layer_types.filter((t) => t === 'full_attention').length;
    const swa = c.layer_types.filter((t) => t === 'sliding_attention').length;
    kvLayers = full + swa;
    swaLayers = swa;
  } else if (c.full_attention_interval) {
    kvLayers = Math.floor(layers / c.full_attention_interval);
  } else if (swaWindow && c.use_sliding_window !== false) {
    if (c.sliding_window_pattern) swaLayers = layers - Math.floor(layers / c.sliding_window_pattern);
    else if (/^gemma2/.test(c.model_type || '')) swaLayers = Math.floor(layers / 2);
  }

  return {
    modelType: c.model_type || raw.model_type || null,
    layers, hidden, heads, kvHeads, headDim,
    intermediate: pick(c, 'intermediate_size', 'n_inner', 'ffn_dim') ?? 4 * hidden,
    vocab: pick(c, 'vocab_size', 'padded_vocab_size') ?? 32000,
    tie: !!(c.tie_word_embeddings ?? raw.tie_word_embeddings),
    maxCtx: pick(c, 'max_position_embeddings', 'n_positions', 'max_sequence_length', 'seq_length') ?? null,
    moe, mla, kvLayers, swaLayers, swaWindow,
  };
}

/** Rough parameter count from architecture (good to ~1–2% for mainstream decoders). */
export function estimateParams(a) {
  const h = a.hidden;
  let attn;
  if (a.mla) {
    const m = a.mla;
    const qkDim = m.nopeDim + m.ropeDim;
    const q = m.qLoraRank ? h * m.qLoraRank + m.qLoraRank * a.heads * qkDim : h * a.heads * qkDim;
    const kv = h * (m.kvLoraRank + m.ropeDim) + m.kvLoraRank * a.heads * (m.nopeDim + m.vDim);
    attn = q + kv + a.heads * m.vDim * h;
  } else {
    attn = 2 * h * a.heads * a.headDim + 2 * h * a.kvHeads * a.headDim;
  }
  const denseMlp = 3 * h * a.intermediate;
  const embed = a.vocab * h * (a.tie ? 1 : 2);

  if (!a.moe) {
    const total = embed + a.layers * (attn + denseMlp);
    return { total, active: total };
  }
  const { experts, topk, moeInter, sharedInter, firstDense } = a.moe;
  const expert = 3 * h * moeInter;
  const shared = 3 * h * sharedInter;
  const router = h * experts;
  const moeLayers = a.layers - firstDense;
  const total = embed + firstDense * (attn + denseMlp)
    + moeLayers * (attn + experts * expert + shared + router);
  const active = embed + firstDense * (attn + denseMlp)
    + moeLayers * (attn + topk * expert + shared + router);
  return { total, active };
}

/** KV cache bytes for `batch` sequences of `ctx` tokens. */
export function kvCacheBytes(a, { ctx, batch = 1, bytes = 2 }) {
  if (!a || !ctx) return 0;
  if (a.mla) return a.layers * (a.mla.kvLoraRank + a.mla.ropeDim) * ctx * batch * bytes;
  const perTokPerLayer = 2 * a.kvHeads * a.headDim * bytes;
  const fullLayers = a.kvLayers - a.swaLayers;
  const swaCtx = a.swaWindow ? Math.min(ctx, a.swaWindow) : ctx;
  return perTokPerLayer * batch * (fullLayers * ctx + a.swaLayers * swaCtx);
}

export const weightsBytes = (params, bpw) => (params * bpw) / 8;

// Fallback shape (Llama/Qwen-like GQA) when config.json is unavailable, e.g. gated repos.
const GUESS = [
  [1.2e9, 24, 2, 64], [2.5e9, 28, 2, 128], [5e9, 28, 8, 128], [10e9, 32, 8, 128],
  [20e9, 40, 8, 128], [40e9, 64, 8, 128], [80e9, 80, 8, 128], [150e9, 88, 8, 128],
  [Infinity, 126, 8, 128],
];
export function guessArch(totalParams) {
  const [, layers, kvHeads, headDim] = GUESS.find(([max]) => totalParams <= max);
  return {
    modelType: null, layers, kvHeads, headDim, heads: kvHeads * 4, hidden: null,
    moe: null, mla: null, kvLayers: layers, swaLayers: 0, swaWindow: 0, maxCtx: null,
    guessed: true,
  };
}
