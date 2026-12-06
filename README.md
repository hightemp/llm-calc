# LLM GPU Calculator

<img src="https://asdertasd.site/counter/llm-calc" alt="llm-calc views">

Static calculator (vanilla JS, no build step) that shows how much memory an LLM needs
and which GPUs can run it. Live: https://hightemp.github.io/llm-calc/

- **Weights** for FP32/BF16/FP8/INT8, AWQ/GPTQ/NF4/MXFP4/NVFP4 and GGUF quants (Q8_0 … IQ1_S).
- **KV cache** from context length, concurrent requests and KV dtype; handles GQA, MLA
  (DeepSeek/Kimi), sliding-window layers (Gemma, gpt-oss) and hybrid linear-attention models.
- **Multi-GPU**: minimal card count (plus the power-of-two for tensor parallel), per-card load.
- **Speed estimate**: decode tok/s (memory-bandwidth bound) and prefill tok/s (compute bound).
- **~160 accelerators** (specs re-checked December 2026): NVIDIA GeForce / RTX PRO Blackwell /
  datacenter up to Rubin, DGX Spark/Station, Jetson Thor; AMD Radeon RX 9000 / Instinct up to
  MI455X / Ryzen AI Max 400; Apple M1–M6 incl. M5 Pro/Max/Ultra; Intel Arc B-series / Arc Pro B70 / Gaudi 3.
  Announced-but-not-final hardware is marked as preliminary.
- **Hugging Face**: paste `org/model` or a link — parameter count comes from safetensors/GGUF
  metadata, architecture from `config.json` (falls back to `base_model` for GGUF repos).
  Gated repos work with an optional HF token (kept in localStorage). If nothing loads, sizes
  are parsed from the name (`7B`, `30B-A3B`, `8x7B`, `270M`).
- RU / EN interface; all settings are kept in the URL hash, so links can be shared.
- Built-in **help** (modal, 13 sections): every setting explained plus a beginner guide —
  quantization formats, context, speed, multi-GPU, which software to use, glossary, FAQ.
  The `?` next to each setting opens the matching section.

## Development

```bash
npm test          # node:test unit tests (no dependencies)
npm run serve     # http://localhost:8080
```

Source lives in `docs/` and is served as-is by GitHub Pages
(Settings → Pages → Deploy from a branch → `main` / `/docs`).

| File | Purpose |
|------|---------|
| `docs/js/calc.js` | quant table, config parsing, param estimation, KV cache |
| `docs/js/gpus.js` | GPU database, fit and speed estimation |
| `docs/js/hf.js` | Hugging Face Hub client |
| `docs/js/parse.js` | sizes / quant hints from model names |
| `docs/js/app.js`, `i18n.js` | UI |
| `docs/js/help.js` | help content (RU/EN) |

Numbers are estimates: real memory use and throughput depend on the engine
(vLLM, llama.cpp, SGLang, MLX…), kernels and drivers.
