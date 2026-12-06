import {
  QUANTS, KV_DTYPES, GiB, quantById, kvCacheBytes, weightsBytes, guessArch,
} from './calc.js';
import { GPUS, VENDORS, fitGpu, estimateSpeed } from './gpus.js';
import { loadModel, searchModels, normalizeModelId } from './hf.js';
import { parseModelName } from './parse.js';
import { sortGpuRows, SORT_KEYS } from './sort.js';
import { setLang, getLang, t } from './i18n.js';
import { HELP, helpSection } from './help.js';

const $ = (sel) => document.querySelector(sel);
const SEGMENTS = ['consumer', 'workstation', 'datacenter', 'unified'];
const QUANT_GROUPS = { float: 'Float', gpu: 'GPU (vLLM / TGI / bnb)', gguf: 'GGUF (llama.cpp / Ollama)' };
const QTABLE_IDS = ['bf16', 'fp8', 'Q8_0', 'Q6_K', 'Q5_K_M', 'Q4_K_M', 'awq4', 'IQ4_XS', 'Q3_K_M', 'IQ3_XXS', 'Q2_K', 'IQ2_XXS'];

const state = {
  modelId: '',
  arch: guessArch(8e9),
  archSource: 'guess', // 'config' | 'guess' | 'manual'
  status: null, // { kind, parts: [] }
  vendors: new Set(Object.keys(VENDORS)),
  segments: new Set(SEGMENTS),
  maxCtx: null,
  sortKey: 'need',
  sortDir: 'asc',
};

// ─── formatting ──────────────────────────────────────────────────
const fmtGB = (bytes) => {
  const g = bytes / GiB;
  return `${g >= 100 ? g.toFixed(0) : g.toFixed(g >= 10 ? 1 : 2)} GB`;
};
const fmtParams = (n) => {
  if (!n) return '–';
  if (n >= 1e12) return `${+(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(2)}B`;
  return `${+(n / 1e6).toFixed(0)}M`;
};
const fmtTok = (x) => (x == null ? '–' : x >= 1000 ? `${(x / 1000).toFixed(1)}k` : x >= 10 ? x.toFixed(0) : x.toFixed(1));
const fmtCtx = (c) => (c >= 1024 ? `${Math.round(c / 1024)}k` : String(c));
const num = (el, fallback = 0) => {
  const v = parseFloat(el.value);
  return Number.isFinite(v) ? v : fallback;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ─── inputs ──────────────────────────────────────────────────────
function buildSelects() {
  const q = $('#quant');
  q.innerHTML = '';
  for (const [group, label] of Object.entries(QUANT_GROUPS)) {
    const og = document.createElement('optgroup');
    og.label = label;
    for (const item of QUANTS.filter((x) => x.group === group)) {
      og.append(new Option(`${item.label} · ${item.bpw} bit`, item.id));
    }
    q.append(og);
  }
  q.value = 'bf16';
  const kv = $('#kv-dtype');
  kv.innerHTML = '';
  for (const d of KV_DTYPES) kv.append(new Option(d.label, d.id));
}

function buildFilters() {
  const v = $('#f-vendor');
  v.innerHTML = '';
  for (const [id, name] of Object.entries(VENDORS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.vendor = id;
    b.textContent = name;
    b.classList.toggle('on', state.vendors.has(id));
    v.append(b);
  }
  const s = $('#f-segment');
  s.innerHTML = '';
  for (const id of SEGMENTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.segment = id;
    b.dataset.i18n = `segment_${id}`;
    b.textContent = t(`segment_${id}`);
    b.classList.toggle('on', state.segments.has(id));
    s.append(b);
  }
}

function readInputs() {
  const total = num($('#p-total')) * 1e9;
  const activeRaw = num($('#p-active'), NaN);
  const active = Number.isFinite(activeRaw) && activeRaw > 0 ? Math.min(activeRaw * 1e9, total || Infinity) : total;
  const quant = quantById($('#quant').value) ?? quantById('bf16');
  const kvDtype = KV_DTYPES.find((d) => d.id === $('#kv-dtype').value) ?? KV_DTYPES[0];
  return {
    total,
    active,
    quant,
    ctx: Math.max(0, Math.round(num($('#ctx')))),
    batch: Math.max(1, Math.round(num($('#batch'), 1))),
    kvDtype,
    overhead: Math.max(0, num($('#overhead'), 1)),
    maxGpus: parseInt($('#max-gpus').value, 10) || 8,
    unified: Math.min(100, Math.max(10, num($('#unified'), 75))) / 100,
    eff: Math.min(100, Math.max(10, num($('#eff'), 60))) / 100,
  };
}

function writeArchInputs() {
  const a = state.arch;
  $('#a-layers').value = a?.layers ?? '';
  $('#a-kvheads').value = a?.kvHeads ?? '';
  $('#a-headdim').value = a?.headDim ?? '';
  const notes = [];
  if (state.archSource === 'guess') notes.push(t('archGuessed'));
  if (a?.mla) notes.push(t('archMla', { r: a.mla.kvLoraRank, p: a.mla.ropeDim }));
  if (a?.swaLayers) notes.push(t('archSwa', { w: a.swaWindow, n: a.swaLayers, l: a.layers }));
  if (a && a.kvLayers < a.layers) notes.push(t('archHybrid', { n: a.kvLayers, l: a.layers }));
  $('#arch-note').textContent = notes.join(' ');
}

function archFromInputs() {
  const layers = parseInt($('#a-layers').value, 10);
  const kvHeads = parseInt($('#a-kvheads').value, 10);
  const headDim = parseInt($('#a-headdim').value, 10);
  if (!(layers > 0 && kvHeads > 0 && headDim > 0)) return;
  state.arch = {
    ...guessArch(1e9), layers, kvHeads, headDim, kvLayers: layers, guessed: false,
  };
  state.archSource = 'manual';
}

// ─── status line ─────────────────────────────────────────────────
function renderStatus() {
  const el = $('#hf-status');
  const s = state.status;
  if (!s) { el.innerHTML = ''; return; }
  if (s.kind === 'loading') { el.innerHTML = `<span class="muted">${esc(t('loading'))}</span>`; return; }
  if (s.kind === 'error') { el.innerHTML = `<span class="err">${esc(t(s.key))}</span>`; return; }
  const parts = s.parts.map((p) => esc(typeof p === 'string' ? p : t(p[0], p[1])));
  const warns = (s.warnings || []).map((w) => `<span class="warn">${esc(t(`w_${w}`))}</span>`);
  el.innerHTML = [`<span class="ok">✓</span> ${parts.join(' · ')}`, ...warns].join('<br>');
}

// ─── compute & render ────────────────────────────────────────────
function compute() {
  const inp = readInputs();
  const arch = state.arch;
  const weights = weightsBytes(inp.total, inp.quant.bpw);
  const kv = kvCacheBytes(arch, { ctx: inp.ctx, batch: inp.batch, bytes: inp.kvDtype.bytes });
  const kvPerSeq = kvCacheBytes(arch, { ctx: inp.ctx, batch: 1, bytes: inp.kvDtype.bytes });
  return { inp, weights, kv, kvPerSeq };
}

function render() {
  const r = compute();
  const { inp, weights, kv } = r;
  const over = inp.overhead * GiB;
  const total = weights + kv + over;

  $('#m-weights').textContent = fmtGB(weights);
  $('#m-weights-s').textContent = `${fmtParams(inp.total)} × ${inp.quant.bpw} bit`;
  $('#m-kv').textContent = fmtGB(kv);
  $('#m-kv-s').textContent = `${fmtCtx(inp.ctx)} × ${inp.batch} · ${inp.kvDtype.label}`;
  $('#m-over').textContent = fmtGB(over);
  $('#m-total').textContent = fmtGB(total);
  $('#m-total-s').textContent = inp.active < inp.total ? `MoE: ${fmtParams(inp.active)} active` : '';
  const pct = (x) => `${total ? (x / total) * 100 : 0}%`;
  $('#m-bar .w').style.width = pct(weights);
  $('#m-bar .kv').style.width = pct(kv);
  $('#m-bar .o').style.width = pct(over);

  // ctx note
  $('#ctx-note').textContent = state.maxCtx ? t('maxCtx', { c: fmtCtx(state.maxCtx) }) : '';
  document.querySelectorAll('#ctx-presets button').forEach((b) => {
    b.classList.toggle('on', +b.dataset.ctx === inp.ctx);
  });

  renderQuantTable(inp, kv + over);
  renderGpus(r);
  saveHash(inp);
}

function renderQuantTable(inp, extra) {
  const box = $('#qtable');
  box.innerHTML = '';
  for (const id of QTABLE_IDS) {
    const q = quantById(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.quant = id;
    b.classList.toggle('on', id === inp.quant.id);
    b.innerHTML = `<span>${esc(q.label.replace('GGUF ', ''))}</span><b>${fmtGB(weightsBytes(inp.total, q.bpw) + extra)}</b>`;
    box.append(b);
  }
}

function renderGpus({ inp, weights, kv, kvPerSeq }) {
  const need = { weights, kv, overheadGiB: inp.overhead };
  const onlyFit = $('#f-fit').checked;

  const rows = [];
  const pool = GPUS.filter((g) => state.vendors.has(g.vendor) && state.segments.has(g.segment));
  for (const gpu of pool) {
    const fit = fitGpu(need, gpu, { maxGpus: inp.maxGpus, unifiedFraction: inp.unified });
    if (onlyFit && !fit.count) continue;
    const speed = fit.count && inp.active > 0
      ? estimateSpeed({ activeParams: inp.active, bpw: inp.quant.bpw, kvBytesPerSeq: kvPerSeq, batch: inp.batch },
        gpu, fit.count, { efficiency: inp.eff })
      : null;
    rows.push({ gpu, fit, speed });
  }

  const sorted = sortGpuRows(rows, state.sortKey, state.sortDir);
  renderSortHeaders();

  const html = sorted.map(({ gpu, fit, speed }) => {
    const unified = gpu.segment === 'unified';
    const mem = unified
      ? `${gpu.vram} GB<div class="sub">${+fit.usableGiB.toFixed(1)} GB GPU</div>`
      : `${gpu.vram} GB`;
    let needCell;
    if (!fit.count) needCell = `<span class="pill no">${esc(t('noFit'))}</span>`;
    else if (fit.count === 1) needCell = '<span class="pill ok">1×</span>';
    else {
      const tp = fit.tpCount !== fit.count ? `<div class="sub">TP ${fit.tpCount}×</div>` : '';
      needCell = `<span class="pill multi">${fit.count}×</span>${tp}`;
    }
    const ratio = fit.perGpuGiB / fit.usableGiB;
    const cls = ratio > 1 ? 'over' : ratio > 0.9 ? 'hi' : '';
    const load = `<div class="load"><div class="bar"><i class="${cls}" style="width:${Math.min(100, ratio * 100)}%"></i></div>`
      + `<small>${ratio > 9.99 ? '>999' : Math.round(ratio * 100)}%</small></div>`;
    const decode = speed
      ? `${fmtTok(speed.decode)}${inp.batch > 1 ? `<div class="sub">Σ ${fmtTok(speed.decodeTotal)}</div>` : ''}`
      : '–';
    return `<tr>
      <td><span class="vendor">${esc(VENDORS[gpu.vendor])}</span>${esc(gpu.name)}
        ${gpu.prelim ? `<span class="prelim" title="${esc(t('prelimHint'))}">${esc(t('prelim'))}</span>` : ''}
        <div class="sub">${esc(t(`segment_${gpu.segment}`))} · ${gpu.year} · ${gpu.bw} GB/s · ${gpu.tflops} TFLOPS</div></td>
      <td class="num">${mem}</td>
      <td class="num">${needCell}</td>
      <td>${load}</td>
      <td class="num">${decode}</td>
      <td class="num">${speed ? fmtTok(speed.prefill) : '–'}</td>
    </tr>`;
  }).join('');
  $('#gpu-table tbody').innerHTML = html;
  $('#gpu-count').textContent = t('shown', { n: rows.length, m: pool.length });
}

function renderSortHeaders() {
  document.querySelectorAll('#gpu-table th').forEach((th) => {
    const key = th.querySelector('[data-sort]')?.dataset.sort;
    const on = key === state.sortKey;
    th.setAttribute('aria-sort', on ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
  });
}

function onSortClick(e) {
  const b = e.target.closest('[data-sort]');
  if (!b) return;
  const key = b.dataset.sort;
  if (key === state.sortKey) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
  else { state.sortKey = key; state.sortDir = SORT_KEYS[key]; }
  render();
}

// ─── Hugging Face ────────────────────────────────────────────────
const token = () => $('#hf-token').value.trim() || undefined;

function setParamsInputs(total, active) {
  $('#p-total').value = total ? +(total / 1e9).toFixed(3) : '';
  $('#p-active').value = active && total && active < total ? +(active / 1e9).toFixed(3) : '';
}

async function loadFromInput() {
  const raw = $('#hf-id').value.trim();
  if (!raw) return;
  const id = normalizeModelId(raw);
  if (!id) {
    // not a repo id: try to read params from the text itself
    state.modelId = '';
    const p = parseModelName(raw);
    if (p?.totalParams || p?.activeParams) applyNameParse(raw, p);
    else state.status = { kind: 'error', key: 'e_not_found' };
    renderStatus();
    render();
    return;
  }
  state.modelId = id;
  state.status = { kind: 'loading' };
  renderStatus();
  $('#hf-load').disabled = true;
  try {
    const m = await loadModel(id, { token: token() });
    if (m.totalParams) setParamsInputs(m.totalParams, m.activeParams);
    if (m.arch) {
      state.arch = m.arch;
      state.archSource = 'config';
    } else {
      state.arch = guessArch(m.totalParams || num($('#p-total')) * 1e9);
      state.archSource = 'guess';
    }
    state.maxCtx = m.maxCtx;
    if (m.quantHint && quantById(m.quantHint)) $('#quant').value = m.quantHint;
    const parts = [];
    if (m.totalParams) {
      const moe = m.activeParams < m.totalParams ? ` / ${fmtParams(m.activeParams)} active` : '';
      parts.push(`${m.id}: ${fmtParams(m.totalParams)}${moe}`);
    } else {
      parts.push(m.id);
    }
    if (m.paramsSource) parts.push([`src_${m.paramsSource}`]);
    if (m.baseModel && m.baseModel !== m.id) parts.push(['base', { b: m.baseModel }]);
    state.status = { kind: 'ok', parts, warnings: m.warnings };
  } catch (e) {
    const p = parseModelName(id);
    if (e.message === 'not_found' && !p) state.status = { kind: 'error', key: 'e_not_found' };
    else if (p) applyNameParse(id, p);
    else state.status = { kind: 'error', key: e.message === 'not_found' ? 'e_not_found' : 'e_network' };
  } finally {
    $('#hf-load').disabled = false;
  }
  writeArchInputs();
  renderStatus();
  render();
}

function applyNameParse(name, p) {
  setParamsInputs(p.totalParams ?? p.activeParams, p.activeParams);
  state.arch = guessArch(p.totalParams ?? p.activeParams);
  state.archSource = 'guess';
  state.maxCtx = null;
  if (p.quantHint && quantById(p.quantHint)) $('#quant').value = p.quantHint;
  state.status = {
    kind: 'ok',
    parts: [['fromName', { p: fmtParams(p.totalParams ?? p.activeParams) + (p.activeParams && p.totalParams ? ` / ${fmtParams(p.activeParams)}` : '') }]],
  };
  writeArchInputs();
}

let searchSeq = 0;
let searchTimer = 0;
function scheduleSearch() {
  clearTimeout(searchTimer);
  const q = $('#hf-id').value.trim();
  if (q.length < 3 || /^https?:/.test(q)) return;
  searchTimer = setTimeout(async () => {
    const seq = ++searchSeq;
    try {
      const list = await searchModels(q, { token: token() });
      if (seq !== searchSeq) return;
      const dl = $('#hf-suggest');
      dl.innerHTML = '';
      for (const m of list) dl.append(new Option(`${m.downloads.toLocaleString()} ↓`, m.id));
    } catch { /* suggestions are optional */ }
  }, 300);
}

// ─── URL hash state ──────────────────────────────────────────────
function saveHash(inp) {
  const p = new URLSearchParams();
  if (state.modelId) p.set('m', state.modelId);
  p.set('p', $('#p-total').value);
  if ($('#p-active').value) p.set('a', $('#p-active').value);
  p.set('q', inp.quant.id);
  p.set('c', inp.ctx);
  if (inp.batch > 1) p.set('b', inp.batch);
  if (inp.kvDtype.id !== 'fp16') p.set('kv', inp.kvDtype.id);
  if (inp.overhead !== 1) p.set('o', inp.overhead);
  if (inp.maxGpus !== 8) p.set('g', inp.maxGpus);
  if (state.sortKey !== 'need' || state.sortDir !== 'asc') p.set('s', `${state.sortKey}.${state.sortDir}`);
  if (state.archSource === 'manual') p.set('arch', `${state.arch.layers},${state.arch.kvHeads},${state.arch.headDim}`);
  history.replaceState(null, '', `#${p}`);
}

function restoreHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const set = (key, sel) => { if (p.has(key)) $(sel).value = p.get(key); };
  set('p', '#p-total');
  set('a', '#p-active');
  if (p.has('q') && quantById(p.get('q'))) $('#quant').value = p.get('q');
  set('c', '#ctx');
  set('b', '#batch');
  set('kv', '#kv-dtype');
  set('o', '#overhead');
  set('g', '#max-gpus');
  if (p.has('s')) {
    const [key, dir] = p.get('s').split('.');
    if (SORT_KEYS[key]) { state.sortKey = key; state.sortDir = dir === 'desc' ? 'desc' : 'asc'; }
  }
  if (p.has('arch')) {
    const [l, h, d] = p.get('arch').split(',').map(Number);
    $('#a-layers').value = l; $('#a-kvheads').value = h; $('#a-headdim').value = d;
    archFromInputs();
  } else {
    state.arch = guessArch(num($('#p-total'), 8) * 1e9);
  }
  if (p.has('m')) {
    $('#hf-id').value = p.get('m');
    return p;
  }
  return null;
}

// ─── help modal ──────────────────────────────────────────────────
let helpId = 'start';

function renderHelp() {
  const list = HELP[getLang()] || HELP.en;
  const sec = helpSection(getLang(), helpId);
  helpId = sec.id;
  const i = list.indexOf(sec);
  $('#help-nav').innerHTML = list.map((s) =>
    `<button type="button" data-sec="${s.id}"${s.id === sec.id ? ' class="on" aria-current="true"' : ''}>${s.title}</button>`).join('');
  $('#help-content').innerHTML = `<h3>${sec.title}</h3>${sec.html}`;
  $('#help-content').scrollTop = 0;
  const prev = list[i - 1], next = list[i + 1];
  $('#help-prev').textContent = prev ? `← ${prev.title}` : '';
  $('#help-prev').hidden = !prev;
  $('#help-next').textContent = next ? `${next.title} →` : '';
  $('#help-next').hidden = !next;
  $('#help-pos').textContent = t('helpPos', { n: i + 1, m: list.length });
}

function openHelp(id) {
  helpId = id || helpId;
  renderHelp();
  const dlg = $('#help');
  if (!dlg.open) dlg.showModal();
  $('#help-nav .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('#help-content').focus({ preventScroll: true });
}

function stepHelp(delta) {
  const list = HELP[getLang()] || HELP.en;
  const next = list[list.findIndex((s) => s.id === helpId) + delta];
  if (next) openHelp(next.id);
}

function initHelp() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-help]');
    if (!b) return;
    e.preventDefault(); // keep <summary> from toggling and <label> from focusing its input
    e.stopPropagation();
    openHelp(b.dataset.help);
  }, true);
  $('#help-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]');
    if (b) openHelp(b.dataset.sec);
  });
  $('#help-prev').addEventListener('click', () => stepHelp(-1));
  $('#help-next').addEventListener('click', () => stepHelp(1));
  $('.help-close').addEventListener('click', () => $('#help').close());
  $('#help').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $('#help').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') stepHelp(1);
    if (e.key === 'ArrowLeft') stepHelp(-1);
  });
}

// ─── wiring ──────────────────────────────────────────────────────
function applyLang(l) {
  setLang(l);
  localStorage.setItem('llmcalc.lang', getLang());
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
  writeArchInputs();
  renderStatus();
  render();
  if ($('#help').open) renderHelp();
}

function init() {
  buildSelects();
  buildFilters();
  $('#hf-token').value = localStorage.getItem('llmcalc.hfToken') || '';
  const hashModel = restoreHash();

  const savedLang = localStorage.getItem('llmcalc.lang');
  const lang = savedLang || ((navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en');

  $('#hf-form').addEventListener('submit', (e) => { e.preventDefault(); loadFromInput(); });
  $('#hf-id').addEventListener('input', scheduleSearch);
  $('#hf-token').addEventListener('change', () => localStorage.setItem('llmcalc.hfToken', $('#hf-token').value.trim()));

  $('#p-total').addEventListener('input', () => {
    if (state.archSource === 'guess') {
      state.arch = guessArch(num($('#p-total'), 1) * 1e9);
      writeArchInputs();
    }
    render();
  });
  for (const sel of ['#a-layers', '#a-kvheads', '#a-headdim']) {
    $(sel).addEventListener('input', () => { archFromInputs(); writeArchInputs(); render(); });
  }
  for (const sel of ['#p-active', '#quant', '#ctx', '#batch', '#kv-dtype', '#overhead', '#max-gpus', '#unified', '#eff', '#f-fit']) {
    $(sel).addEventListener(sel.startsWith('#f-') || $(sel).tagName === 'SELECT' ? 'change' : 'input', render);
  }
  $('#gpu-table thead').addEventListener('click', onSortClick);
  $('#ctx-presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ctx]');
    if (!b) return;
    $('#ctx').value = b.dataset.ctx;
    render();
  });
  $('#qtable').addEventListener('click', (e) => {
    const b = e.target.closest('[data-quant]');
    if (!b) return;
    $('#quant').value = b.dataset.quant;
    render();
  });
  $('#f-vendor').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vendor]');
    if (!b) return;
    const id = b.dataset.vendor;
    if (state.vendors.has(id)) state.vendors.delete(id); else state.vendors.add(id);
    b.classList.toggle('on', state.vendors.has(id));
    render();
  });
  $('#f-segment').addEventListener('click', (e) => {
    const b = e.target.closest('[data-segment]');
    if (!b) return;
    const id = b.dataset.segment;
    if (state.segments.has(id)) state.segments.delete(id); else state.segments.add(id);
    b.classList.toggle('on', state.segments.has(id));
    render();
  });
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang)));
  initHelp();

  applyLang(lang);
  if (hashModel) {
    const overrides = new URLSearchParams(hashModel);
    loadFromInput().then(() => {
      // keep user-chosen settings from the shared link over model hints
      if (overrides.has('q') && quantById(overrides.get('q'))) $('#quant').value = overrides.get('q');
      render();
    });
  }
}

init();
