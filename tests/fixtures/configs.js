// Trimmed real config.json files (only fields the calculator reads).
export const llama3_8b = {
  model_type: 'llama', hidden_size: 4096, num_hidden_layers: 32, num_attention_heads: 32,
  num_key_value_heads: 8, intermediate_size: 14336, vocab_size: 128256,
  tie_word_embeddings: false, max_position_embeddings: 8192,
};
export const qwen3_30b_a3b = {
  model_type: 'qwen3_moe', hidden_size: 2048, num_hidden_layers: 48, num_attention_heads: 32,
  num_key_value_heads: 4, head_dim: 128, intermediate_size: 6144, moe_intermediate_size: 768,
  num_experts: 128, num_experts_per_tok: 8, vocab_size: 151936, tie_word_embeddings: false,
  max_position_embeddings: 40960, use_sliding_window: false, sliding_window: null,
};
export const mixtral_8x7b = {
  model_type: 'mixtral', hidden_size: 4096, num_hidden_layers: 32, num_attention_heads: 32,
  num_key_value_heads: 8, intermediate_size: 14336, num_local_experts: 8,
  num_experts_per_tok: 2, vocab_size: 32000, tie_word_embeddings: false,
  max_position_embeddings: 32768, sliding_window: null,
};
export const deepseek_v3 = {
  model_type: 'deepseek_v3', hidden_size: 7168, num_hidden_layers: 61, num_attention_heads: 128,
  num_key_value_heads: 128, q_lora_rank: 1536, kv_lora_rank: 512, qk_nope_head_dim: 128,
  qk_rope_head_dim: 64, v_head_dim: 128, intermediate_size: 18432, moe_intermediate_size: 2048,
  n_routed_experts: 256, n_shared_experts: 1, num_experts_per_tok: 8, first_k_dense_replace: 3,
  vocab_size: 129280, tie_word_embeddings: false, max_position_embeddings: 163840,
};
export const gpt_oss_20b = {
  model_type: 'gpt_oss', hidden_size: 2880, num_hidden_layers: 24, num_attention_heads: 64,
  num_key_value_heads: 8, head_dim: 64, intermediate_size: 2880, num_local_experts: 32,
  experts_per_token: 4, num_experts_per_tok: 4, vocab_size: 201088, tie_word_embeddings: false,
  sliding_window: 128, max_position_embeddings: 131072,
  layer_types: Array.from({ length: 24 }, (_, i) => (i % 2 ? 'full_attention' : 'sliding_attention')),
};
export const gemma3_27b = {
  model_type: 'gemma3',
  text_config: {
    model_type: 'gemma3_text', hidden_size: 5376, num_hidden_layers: 62, num_attention_heads: 32,
    num_key_value_heads: 16, head_dim: 128, intermediate_size: 21504, vocab_size: 262208,
    sliding_window: 1024, sliding_window_pattern: 6, max_position_embeddings: 131072,
  },
};
export const qwen3_next = {
  model_type: 'qwen3_next', hidden_size: 2048, num_hidden_layers: 48, num_attention_heads: 16,
  num_key_value_heads: 2, head_dim: 256, full_attention_interval: 4, num_experts: 512,
  num_experts_per_tok: 10, moe_intermediate_size: 512, vocab_size: 151936,
};
