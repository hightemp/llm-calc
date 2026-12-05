// Hugging Face Hub client (browser fetch; the Hub sends CORS headers for any origin).
import { archFromConfig, estimateParams } from './calc.js';
import { parseModelName, detectQuant } from './parse.js';

export const HF = 'https://huggingface.co';

export function normalizeModelId(input) {
  let s = String(input || '').trim();
  s = s.replace(/^https?:\/\//, '').replace(/^(www\.)?(huggingface\.co|hf\.co)\//, '');
  const parts = s.split(/[/?#]/).filter(Boolean);
  if (parts.length < 2) return null;
  return `${parts[0]}/${parts[1]}`;
}

function headers(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function getJson(url, { fetchFn, token }) {
  const res = await fetchFn(url, { headers: headers(token) });
  if (!res.ok) {
    const err = new Error(res.status === 404 ? 'not_found' : `http_${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

const defaultFetch = (...a) => globalThis.fetch(...a);

export async function searchModels(query, { fetchFn = defaultFetch, token, limit = 12 } = {}) {
  const q = encodeURIComponent(query.trim());
  const url = `${HF}/api/models?search=${q}&limit=${limit}&sort=downloads&direction=-1`;
  const list = await getJson(url, { fetchFn, token });
  return list.map((m) => ({ id: m.id, downloads: m.downloads ?? 0 }));
}

function quantFromConfig(cfg) {
  const qc = cfg?.quantization_config;
  if (!qc) return null;
  const method = String(qc.quant_method || '').toLowerCase();
  const bits = qc.bits ?? qc.w_bit;
  if (method === 'awq') return 'awq4';
  if (method === 'gptq') return bits === 8 ? 'gptq8' : 'gptq4';
  if (method === 'fp8' || method === 'fbgemm_fp8') return 'fp8';
  if (method === 'mxfp4') return 'mxfp4';
  if (method === 'bitsandbytes') return qc.load_in_4bit ? 'nf4' : 'int8';
  return null;
}

function firstBaseModel(cardData) {
  const b = cardData?.base_model;
  if (!b) return null;
  return Array.isArray(b) ? b[0] : b;
}

async function tryConfig(id, opts) {
  try {
    return await getJson(`${HF}/${id}/resolve/main/config.json`, opts);
  } catch (e) {
    return { __error: e.status ?? 0 };
  }
}

/**
 * Fetch everything the calculator needs about a repo.
 * @returns {Promise<{id, totalParams, activeParams, paramsSource, arch, config, baseModel,
 *   quantHint, maxCtx, gated, warnings:string[]}>}
 */
export async function loadModel(input, { fetchFn = defaultFetch, token } = {}) {
  const id = normalizeModelId(input) ?? String(input).trim();
  const opts = { fetchFn, token };
  const expand = ['safetensors', 'gguf', 'config', 'cardData', 'gated']
    .map((e) => `expand[]=${e}`).join('&');
  const info = await getJson(`${HF}/api/models/${id}?${expand}`, opts);

  const warnings = [];
  const baseModel = firstBaseModel(info.cardData);
  let config = await tryConfig(id, opts);
  if (config.__error && baseModel && baseModel !== id) {
    const baseCfg = await tryConfig(baseModel, opts);
    if (!baseCfg.__error) config = baseCfg;
  }
  if (config.__error) {
    warnings.push(config.__error === 401 || config.__error === 403 || info.gated ? 'gated' : 'no_config');
    config = null;
  }
  const arch = archFromConfig(config);
  const fromName = parseModelName(id);

  let totalParams = null;
  let paramsSource = null;
  if (info.safetensors?.total) {
    totalParams = info.safetensors.total;
    paramsSource = 'safetensors';
  } else if (info.gguf?.total) {
    totalParams = info.gguf.total;
    paramsSource = 'gguf';
  } else if (arch) {
    totalParams = Math.round(estimateParams(arch).total);
    paramsSource = 'config';
  } else if (fromName?.totalParams) {
    totalParams = fromName.totalParams;
    paramsSource = 'name';
  } else {
    warnings.push('no_params');
  }

  let activeParams = totalParams;
  if (fromName?.activeParams && fromName.totalParams) {
    activeParams = fromName.activeParams;
  } else if (arch?.moe && totalParams) {
    const est = estimateParams(arch);
    activeParams = Math.round(totalParams * (est.active / est.total));
  }

  return {
    id,
    totalParams,
    activeParams,
    paramsSource,
    arch,
    config,
    baseModel,
    quantHint: quantFromConfig(config) ?? detectQuant(id),
    maxCtx: arch?.maxCtx ?? info.gguf?.context_length ?? null,
    gated: !!info.gated,
    warnings,
  };
}
