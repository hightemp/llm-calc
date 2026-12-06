export const DICT = {
  ru: {
    title: 'LLM GPU калькулятор',
    subtitle: 'Сколько видеопамяти нужно модели и на каких GPU она запустится',
    help: 'Справка',
    helpTitle: 'Справка',
    helpOpen: 'Открыть справку по этому пункту',
    close: 'Закрыть',
    helpPos: '{n} из {m}',
    model: 'Модель',
    hfPlaceholder: 'Qwen/Qwen3-30B-A3B или ссылка на huggingface.co',
    load: 'Загрузить',
    loading: 'Загрузка…',
    tokenSummary: 'HF токен (для закрытых моделей)',
    tokenHint: 'Хранится только в localStorage этого браузера и отправляется лишь на huggingface.co.',
    totalParams: 'Всего параметров, млрд',
    activeParams: 'Активных параметров, млрд (MoE)',
    activeHint: 'Для dense-моделей = всего. Влияет только на скорость.',
    arch: 'Архитектура (для KV-кэша)',
    layers: 'Слоёв',
    kvHeads: 'KV-голов',
    headDim: 'Размер головы',
    archGuessed: 'config.json недоступен — архитектура оценена по размеру, поправьте вручную при необходимости.',
    archMla: 'MLA: кэшируется латент {r} + RoPE {p} на слой.',
    archSwa: 'Sliding window {w} токенов на {n} из {l} слоёв.',
    archHybrid: 'Гибридная модель: KV хранится только в {n} из {l} слоёв.',
    inference: 'Инференс',
    quant: 'Квантизация весов',
    ctx: 'Контекст, токенов',
    batch: 'Параллельных запросов',
    kvDtype: 'Тип KV-кэша',
    advanced: 'Дополнительно',
    overhead: 'Накладные расходы на GPU, ГБ',
    overheadHint: 'CUDA/ROCm контекст, активации, буферы.',
    unified: 'Доступно GPU из общей памяти, %',
    unifiedHint: 'macOS по умолчанию отдаёт GPU ~65–75% RAM.',
    maxGpus: 'Максимум GPU',
    efficiency: 'Эффективность памяти, %',
    efficiencyHint: 'Доля пиковой пропускной способности, реально достигаемая при декодировании.',
    memory: 'Память',
    weights: 'Веса',
    kv: 'KV-кэш',
    overheadShort: 'Накладные',
    total: 'Итого (1 GPU)',
    quantTable: 'Размер по квантизациям',
    gpus: 'Видеокарты',
    onlyFit: 'Только подходящие',
    colGpu: 'GPU',
    colMem: 'Память',
    colNeed: 'Нужно',
    colLoad: 'Загрузка',
    colDecode: 'Генерация, ток/с',
    colPrefill: 'Prefill, ток/с',
    noFit: 'не влезает',
    prelim: 'предв.',
    prelimHint: 'Анонсировано или только начало поставляться: характеристики предварительные',
    segment_consumer: 'Игровые',
    segment_workstation: 'Рабочие станции',
    segment_datacenter: 'Дата-центр',
    segment_unified: 'Общая память',
    shown: 'Показано {n} из {m}',
    src_safetensors: 'параметры из safetensors',
    src_gguf: 'параметры из GGUF',
    src_config: 'параметры оценены по config.json',
    src_name: 'параметры взяты из названия',
    w_gated: 'закрытая модель: config.json недоступен без токена',
    w_no_config: 'config.json не найден',
    w_no_params: 'не удалось определить число параметров — введите вручную',
    e_not_found: 'Модель не найдена',
    e_network: 'Ошибка сети или Hugging Face недоступен',
    fromName: 'Из названия: {p}',
    base: 'базовая модель: {b}',
    maxCtx: 'макс. контекст модели: {c}',
    notesTitle: 'Как считается',
    notes: `<li><b>Веса</b> = параметры × бит на вес / 8. Для GGUF взяты эффективные значения по размерам файлов llama.cpp (Q4_K_M ≈ 4.85 бит), для AWQ/GPTQ — группа 128.</li>
<li><b>KV-кэш</b> = 2 × слои × KV-головы × размер головы × контекст × запросы × байт. Учитываются GQA, MLA (DeepSeek/Kimi), sliding window (Gemma, gpt-oss) и гибридные слои с линейным вниманием.</li>
<li><b>Несколько GPU</b>: модель делится поровну (как tensor/pipeline parallel), накладные расходы добавляются на каждую карту. vLLM/SGLang с tensor parallel обычно требуют степень двойки — она показана рядом.</li>
<li><b>Генерация</b>: за каждый токен читаются все активные веса и KV-кэш запроса, поэтому скорость ≈ пропускная способность × эффективность / прочитанные байты. При tensor parallel пропускная способность складывается (×0.85 на связь); при разбиении по слоям в llama.cpp прироста скорости нет.</li>
<li><b>Prefill</b> ≈ 40% пиковых FP16 TFLOPS / (2 × активные параметры). Это грубые оценки, реальные цифры зависят от движка, драйверов и ядер.</li>`,
  },
  en: {
    title: 'LLM GPU Calculator',
    subtitle: 'How much VRAM a model needs and which GPUs can run it',
    help: 'Help',
    helpTitle: 'Help',
    helpOpen: 'Open help for this item',
    close: 'Close',
    helpPos: '{n} of {m}',
    model: 'Model',
    hfPlaceholder: 'Qwen/Qwen3-30B-A3B or a huggingface.co link',
    load: 'Load',
    loading: 'Loading…',
    tokenSummary: 'HF token (for gated models)',
    tokenHint: 'Stored only in this browser’s localStorage and sent only to huggingface.co.',
    totalParams: 'Total parameters, B',
    activeParams: 'Active parameters, B (MoE)',
    activeHint: 'Equals total for dense models. Affects speed only.',
    arch: 'Architecture (for KV cache)',
    layers: 'Layers',
    kvHeads: 'KV heads',
    headDim: 'Head dim',
    archGuessed: 'config.json unavailable — architecture guessed from size; adjust if you know better.',
    archMla: 'MLA: caches latent {r} + RoPE {p} per layer.',
    archSwa: 'Sliding window of {w} tokens on {n} of {l} layers.',
    archHybrid: 'Hybrid model: KV is kept in {n} of {l} layers only.',
    inference: 'Inference',
    quant: 'Weight quantization',
    ctx: 'Context, tokens',
    batch: 'Concurrent requests',
    kvDtype: 'KV cache type',
    advanced: 'Advanced',
    overhead: 'Overhead per GPU, GB',
    overheadHint: 'CUDA/ROCm context, activations, buffers.',
    unified: 'Unified memory usable by GPU, %',
    unifiedHint: 'macOS gives the GPU ~65–75% of RAM by default.',
    maxGpus: 'Max GPUs',
    efficiency: 'Memory efficiency, %',
    efficiencyHint: 'Share of peak bandwidth actually achieved during decoding.',
    memory: 'Memory',
    weights: 'Weights',
    kv: 'KV cache',
    overheadShort: 'Overhead',
    total: 'Total (1 GPU)',
    quantTable: 'Size by quantization',
    gpus: 'GPUs',
    onlyFit: 'Only fitting',
    colGpu: 'GPU',
    colMem: 'Memory',
    colNeed: 'Needed',
    colLoad: 'Load',
    colDecode: 'Decode, tok/s',
    colPrefill: 'Prefill, tok/s',
    noFit: 'does not fit',
    prelim: 'prelim',
    prelimHint: 'Announced or just shipping: specs are preliminary',
    segment_consumer: 'Consumer',
    segment_workstation: 'Workstation',
    segment_datacenter: 'Datacenter',
    segment_unified: 'Unified memory',
    shown: 'Showing {n} of {m}',
    src_safetensors: 'params from safetensors',
    src_gguf: 'params from GGUF',
    src_config: 'params estimated from config.json',
    src_name: 'params taken from the name',
    w_gated: 'gated model: config.json needs a token',
    w_no_config: 'config.json not found',
    w_no_params: 'could not determine parameter count — enter it manually',
    e_not_found: 'Model not found',
    e_network: 'Network error or Hugging Face unavailable',
    fromName: 'From name: {p}',
    base: 'base model: {b}',
    maxCtx: 'model max context: {c}',
    notesTitle: 'How it is calculated',
    notes: `<li><b>Weights</b> = params × bits per weight / 8. GGUF uses effective values from llama.cpp file sizes (Q4_K_M ≈ 4.85 bits); AWQ/GPTQ assume group size 128.</li>
<li><b>KV cache</b> = 2 × layers × KV heads × head dim × context × requests × bytes. Handles GQA, MLA (DeepSeek/Kimi), sliding window (Gemma, gpt-oss) and hybrid linear-attention layers.</li>
<li><b>Multiple GPUs</b>: the model is split evenly (tensor/pipeline parallel), overhead is added per card. vLLM/SGLang tensor parallel usually needs a power of two — shown alongside.</li>
<li><b>Decode</b>: every token reads all active weights and the request’s KV cache, so speed ≈ bandwidth × efficiency / bytes read. Tensor parallel adds bandwidth (×0.85 for comms); llama.cpp layer split does not speed up decoding.</li>
<li><b>Prefill</b> ≈ 40% of peak FP16 TFLOPS / (2 × active params). These are rough estimates; real numbers depend on engine, drivers and kernels.</li>`,
  },
};

let lang = 'ru';

export function setLang(l) {
  lang = DICT[l] ? l : 'en';
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  });
  document.title = t('title');
}

export const getLang = () => lang;

export function t(key, vars = {}) {
  const s = DICT[lang][key] ?? DICT.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}
