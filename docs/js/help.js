// Help content shown in the modal. Each language must have the same section ids
// in the same order (checked by tests/help.test.js).

export const HELP = {
  ru: [
    {
      id: 'start',
      title: 'С чего начать',
      html: `
<p>Калькулятор отвечает на два вопроса: <b>сколько видеопамяти нужно модели</b> и <b>на каких видеокартах она запустится и с какой скоростью</b>.</p>
<ol>
  <li><b>Выберите модель.</b> Вставьте ID с Hugging Face (например <code>Qwen/Qwen3-30B-A3B</code>) или ссылку и нажмите «Загрузить». Можно просто вписать число параметров вручную.</li>
  <li><b>Выберите квантизацию.</b> Если не знаете, что взять, начните с <code>Q4_K_M</code>: это самый популярный вариант для домашнего запуска.</li>
  <li><b>Задайте контекст</b>, то есть сколько текста модель держит в памяти. Для чата хватает 8–16k, для работы с документами и кодом нужно 32k и больше.</li>
  <li><b>Смотрите таблицу видеокарт.</b> Зелёная метка «1×» значит, что модель помещается в одну карту. Жёлтая «2×», «4×» значит, что нужно несколько карт. Колонка «Генерация» показывает примерную скорость ответа.</li>
</ol>
<p>Все настройки сохраняются в адресе страницы, поэтому ссылкой можно поделиться, и у получателя откроется тот же расчёт.</p>
<div class="tip"><b>Правило на пальцах:</b> 1 млрд параметров занимает ~2 ГБ в FP16, ~1 ГБ в 8 битах и ~0.6 ГБ в Q4. Модель 8B в Q4 занимает около 5 ГБ, 70B около 42 ГБ.</div>`,
    },
    {
      id: 'basics',
      title: 'Куда уходит память',
      html: `
<p>Чтобы модель работала быстро, всё нужное должно лежать в памяти видеокарты (VRAM). Память расходуется на три вещи:</p>
<ul>
  <li><b>Веса.</b> Это сама модель, миллиарды чисел. Их объём = число параметров × бит на параметр / 8. От размера модели и квантизации зависит больше всего.</li>
  <li><b>KV-кэш.</b> Это «рабочая память» диалога: для каждого токена контекста модель хранит промежуточные ключи и значения внимания. Растёт линейно с длиной контекста и числом параллельных запросов. На длинном контексте может сравняться с весами или превысить их.</li>
  <li><b>Накладные расходы.</b> Это контекст драйвера CUDA/ROCm/Metal, буферы активаций и фрагментация, обычно 0.5–2 ГБ на каждую карту.</li>
</ul>
<p>Если памяти не хватает, движок либо откажется загружаться, либо (llama.cpp, Ollama, LM Studio) переложит часть слоёв в оперативную память. Модель запустится, но станет в разы медленнее. Калькулятор такую выгрузку не считает: он показывает, что помещается в видеопамять целиком.</p>
<h4>Почему важна пропускная способность памяти</h4>
<p>Чтобы сгенерировать каждый токен, нужно прочитать все активные веса из памяти. Поэтому скорость ответа упирается не в «мощность» GPU, а в то, сколько гигабайт в секунду умеет читать его память. RTX 4090 читает ~1 ТБ/с, Mac M4 Max ~0.5 ТБ/с, обычная DDR5 в ПК ~0.08 ТБ/с.</p>`,
    },
    {
      id: 'model',
      title: 'Модель и параметры',
      html: `
<h4>Загрузка с Hugging Face</h4>
<p>Принимается ID вида <code>владелец/модель</code> или любая ссылка на huggingface.co. По мере ввода появляются подсказки из поиска HF. После загрузки калькулятор берёт:</p>
<ul>
  <li>точное число параметров из метаданных safetensors или GGUF;</li>
  <li>архитектуру из <code>config.json</code> (нужна для KV-кэша);</li>
  <li>квантизацию: из <code>quantization_config</code> или из имени (<code>-AWQ</code>, <code>-FP8</code>, <code>Q4_K_M</code>…);</li>
  <li>максимальный контекст модели.</li>
</ul>
<p>Для GGUF-репозиториев, где нет <code>config.json</code>, архитектура берётся из базовой модели (поле <code>base_model</code>). Если HF недоступен, параметры вычисляются из названия: <code>Llama-3.1-8B</code> → 8B, <code>Qwen3-30B-A3B</code> → 30B, из них 3B активных, <code>Mixtral-8x7B</code> → ~47B.</p>
<h4>HF токен</h4>
<p>Нужен только для закрытых (gated) моделей вроде Llama или Gemma: без него <code>config.json</code> не отдаётся, и архитектура оценивается по размеру. Токен создаётся в настройках HF (Access Tokens, права read). Он хранится в localStorage вашего браузера и отправляется только на huggingface.co.</p>
<h4>Всего параметров / Активных параметров</h4>
<p><b>Всего параметров</b> определяет объём весов, то есть сколько памяти нужно.</p>
<p><b>Активных параметров</b> важно для моделей <b>MoE</b> (Mixture of Experts: Qwen3-30B-A3B, gpt-oss, DeepSeek, Mixtral). У них много «экспертов», но на каждый токен работает лишь несколько. Память нужна под все параметры, а скорость определяется только активными. Поэтому MoE на 30B с 3B активных отвечает почти как модель на 3B, но занимает память как модель на 30B.</p>
<p>У обычных (dense) моделей поле активных параметров оставьте пустым: значит «равно всем».</p>`,
    },
    {
      id: 'arch',
      title: 'Архитектура',
      html: `
<p>Эти три числа нужны только для расчёта KV-кэша. При загрузке с HF они заполняются сами, вручную их стоит править, если модель закрытая или неизвестная.</p>
<ul>
  <li><b>Слоёв</b> (<code>num_hidden_layers</code>): сколько трансформерных блоков в модели. KV хранится для каждого слоя.</li>
  <li><b>KV-голов</b> (<code>num_key_value_heads</code>). В современных моделях используется GQA: голов внимания много (например 32), а голов ключей и значений мало (обычно 8). Чем их меньше, тем меньше KV-кэш. Старые модели без GQA хранят KV для всех голов, и кэш у них в 4–8 раз больше.</li>
  <li><b>Размер головы</b> (<code>head_dim</code>, обычно 64–256): длина вектора одной головы.</li>
</ul>
<p>Формула: KV = 2 (ключи и значения) × слои × KV-головы × размер головы × контекст × запросы × байт на число.</p>
<h4>Особые случаи (определяются по config.json автоматически)</h4>
<ul>
  <li><b>MLA</b> (DeepSeek V3/R1, Kimi K2) хранит сжатый латентный вектор вместо полных K и V, поэтому кэш в разы меньше.</li>
  <li><b>Sliding window</b> (Gemma 2/3, gpt-oss): часть слоёв смотрит только на последние N токенов, и для них кэш не растёт дальше окна.</li>
  <li><b>Гибридные модели</b> (Qwen3-Next, Jamba и др.): слои с линейным вниманием или Mamba не хранят KV, поэтому кэш считается только по слоям с полным вниманием.</li>
</ul>
<p>Если под полями написано «архитектура оценена по размеру», цифры подобраны по типичной модели такого размера, и KV может отличаться в 2–3 раза.</p>`,
    },
    {
      id: 'quant',
      title: 'Квантизация',
      html: `
<p>Квантизация хранит веса меньшим числом бит. Модель становится меньше и быстрее, но немного теряет в качестве. Чем крупнее модель, тем легче она переносит сильное сжатие.</p>
<table class="help-table">
  <thead><tr><th>Тип</th><th>Бит/вес</th><th>Где используется</th><th>Качество</th></tr></thead>
  <tbody>
    <tr><td>FP32</td><td>32</td><td>обучение</td><td>эталон, для инференса избыточно</td></tr>
    <tr><td>BF16 / FP16</td><td>16</td><td>оригинальные веса, vLLM, SGLang</td><td>без потерь</td></tr>
    <tr><td>FP8, INT8</td><td>8</td><td>vLLM/SGLang на Ada, Hopper, Blackwell, MI300+</td><td>практически без потерь</td></tr>
    <tr><td>Q8_0</td><td>8.5</td><td>llama.cpp, Ollama, LM Studio</td><td>практически без потерь</td></tr>
    <tr><td>Q6_K, Q5_K_M</td><td>5.5–6.6</td><td>GGUF</td><td>потери едва заметны</td></tr>
    <tr><td><b>Q4_K_M</b></td><td>4.85</td><td>GGUF, по умолчанию в Ollama</td><td><b>лучший баланс</b>, небольшие потери</td></tr>
    <tr><td>AWQ, GPTQ (4 бит)</td><td>~4.25</td><td>vLLM, SGLang, TGI</td><td>близко к Q4_K_M</td></tr>
    <tr><td>MXFP4, NVFP4</td><td>~4.25–4.5</td><td>gpt-oss, Blackwell, MI350</td><td>хорошее, если модель обучена или откалибрована под формат</td></tr>
    <tr><td>Q3_K, IQ3</td><td>3.4–4</td><td>GGUF</td><td>заметные потери, оправдано для 70B+</td></tr>
    <tr><td>Q2_K, IQ2, IQ1</td><td>1.6–3</td><td>GGUF</td><td>сильные потери, только для очень больших моделей</td></tr>
  </tbody>
</table>
<p><b>Как выбрать.</b> Если памяти хватает, берите Q6_K или Q8_0. Обычный выбор — Q4_K_M. Если модель не помещается, сначала попробуйте модель поменьше в Q4, а не большую в Q2: 14B в Q4 обычно лучше 32B в Q2.</p>
<p><b>Формат зависит от движка:</b> GGUF (Q*_K, IQ*) работает в llama.cpp, Ollama и LM Studio. AWQ, GPTQ и FP8 работают в vLLM и SGLang. Для Mac есть ещё MLX с 4- и 8-битными вариантами (по размеру близки к AWQ и Q8_0).</p>
<p>Значения бит на вес для GGUF эффективные, с учётом масштабов и смешанных слоёв, поэтому совпадают с реальными размерами файлов. Список «Размер по квантизациям» под карточками памяти показывает вес модели во всех форматах сразу; щёлкните по строке, чтобы выбрать формат.</p>`,
    },
    {
      id: 'ctx',
      title: 'Контекст, запросы, KV-кэш',
      html: `
<h4>Контекст, токенов</h4>
<p>Контекст — сколько токенов модель видит одновременно: системный промпт, вся переписка, вложенные документы и сам ответ. Токен — кусок слова. В английском 1 токен ≈ 0.75 слова. В русском токенов на то же слово обычно больше, примерно 1 токен на 3–4 символа. 8k токенов — это ~10 страниц текста, 128k — небольшая книга.</p>
<ul>
  <li>Для чата и простых вопросов хватает 4–8k.</li>
  <li>Для RAG и работы с документами нужно 16–32k.</li>
  <li>Для агентов, кода и больших файлов нужно 64–128k и больше.</li>
</ul>
<p>Калькулятор считает память под весь заданный контекст сразу, как это делают vLLM и llama.cpp при запуске (<code>--max-model-len</code>, <code>-c</code>). Под полем показан максимальный контекст загруженной модели: больше него задавать нет смысла.</p>
<h4>Параллельных запросов</h4>
<p>Сколько диалогов обслуживается одновременно. Для личного использования ставьте 1. Для сервера на несколько пользователей KV-кэш умножается на число запросов, а суммарная скорость растёт: веса читаются один раз на всех.</p>
<h4>Тип KV-кэша</h4>
<p>KV-кэш тоже можно сжимать:</p>
<ul>
  <li><b>FP16</b> — по умолчанию, без потерь.</li>
  <li><b>FP8 / Q8</b> — вдвое меньше, потери почти незаметны: <code>--kv-cache-dtype fp8</code> в vLLM, <code>-ctk q8_0 -ctv q8_0</code> в llama.cpp, <code>OLLAMA_KV_CACHE_TYPE=q8_0</code> в Ollama.</li>
  <li><b>Q4</b> — вчетверо меньше, но на длинном контексте может ухудшать точность.</li>
</ul>`,
    },
    {
      id: 'advanced',
      title: 'Дополнительные настройки',
      html: `
<ul>
  <li><b>Накладные расходы на GPU, ГБ</b> (по умолчанию 1) — память, которую не получат ни веса, ни кэш: контекст CUDA/ROCm, буферы активаций, CUDA graphs. Добавляется на <i>каждую</i> карту. Для vLLM с большим батчем ставьте 2–3 ГБ, для llama.cpp с небольшим контекстом хватит 0.5.</li>
  <li><b>Максимум GPU</b> — сколько карт вы готовы объединить. Если модели нужно больше, в таблице будет «не влезает».</li>
  <li><b>Доступно GPU из общей памяти, %</b> — для Apple Silicon, AMD Ryzen AI Max, NVIDIA DGX Spark и Jetson. У них одна память на CPU и GPU, и системе тоже нужна её часть. macOS по умолчанию отдаёт видеоядру ~65–75% RAM. Лимит можно поднять командой <code>sudo sysctl iogpu.wired_limit_mb=&lt;МБ&gt;</code>, но оставьте системе хотя бы 8 ГБ.</li>
  <li><b>Эффективность памяти, %</b> (по умолчанию 60) — какая доля паспортной пропускной способности реально достигается при генерации. В хорошо оптимизированных движках на NVIDIA это 70–85%, на Mac, AMD и Intel чаще 50–65%. Меняет только оценку скорости.</li>
</ul>`,
    },
    {
      id: 'results',
      title: 'Как читать результаты',
      html: `
<h4>Карточки памяти</h4>
<p>Карточки показывают веса, KV-кэш, накладные расходы и итог для одной видеокарты. Цветная полоса под ними показывает, что занимает больше места. Если KV-кэш большой, уменьшите контекст или выберите тип KV FP8.</p>
<h4>Таблица видеокарт</h4>
<ul>
  <li><b>Память</b> — объём памяти одной карты. Для систем с общей памятью указан весь объём, а в расчёте используется доля из настроек.</li>
  <li><b>Нужно</b> — минимальное число карт. Зелёная метка значит одна карта, жёлтая — несколько, красная — не помещается даже в максимум. Строка «TP N×» под числом показывает ближайшую степень двойки: столько карт нужно для tensor parallel в vLLM и SGLang.</li>
  <li><b>Загрузка</b> — сколько памяти карт будет занято. Выше ~90% места почти не остаётся, и движок может не стартовать: лучше взять запас.</li>
  <li><b>Генерация, ток/с</b> — скорость появления текста для одного запроса. При нескольких запросах строка «Σ» показывает суммарную скорость всех запросов.</li>
  <li><b>Prefill, ток/с</b> — скорость «прочтения» промпта до начала ответа.</li>
</ul>
<p>Фильтры сверху оставляют нужных производителей и классы устройств: игровые, рабочие станции, дата-центр, общая память. «Только подходящие» скрывает то, во что модель не помещается. По любому столбцу можно сортировать щелчком по заголовку.</p>
<p>Метка <span class="prelim-demo">предв.</span> означает, что устройство только анонсировано или начало поставляться, и характеристики могут уточниться.</p>`,
    },
    {
      id: 'speed',
      title: 'Скорость: генерация и prefill',
      html: `
<p>У инференса LLM две фазы с разными узкими местами:</p>
<ul>
  <li><b>Prefill</b> — обработка промпта. Все токены считаются параллельно, поэтому фаза упирается в вычисления (TFLOPS). Определяет, сколько ждать первого слова: промпт на 10k токенов при 2000 ток/с обрабатывается 5 секунд.</li>
  <li><b>Генерация (decode)</b> — токены выдаются по одному, и для каждого читаются все активные веса и KV-кэш. Упирается в пропускную способность памяти.</li>
</ul>
<h4>Какая скорость комфортна</h4>
<ul>
  <li><b>Меньше 5 ток/с</b> — медленнее, чем читает человек, подходит только для фоновых задач.</li>
  <li><b>10–20 ток/с</b> — комфортно для чата.</li>
  <li><b>30+ ток/с</b> — быстро; нужно для агентов и кода, где модель пишет много.</li>
</ul>
<p>Модели с «рассуждениями» (reasoning) выдают тысячи скрытых токенов перед ответом, поэтому скорость для них особенно важна.</p>
<p>Оценки калькулятора — верхняя граница для хорошо настроенного движка. На практике бывает на 10–40% меньше из-за драйверов, ядер, длины контекста и других причин. Рост контекста тоже замедляет генерацию: KV-кэш приходится читать на каждом токене.</p>`,
    },
    {
      id: 'multigpu',
      title: 'Несколько GPU и Mac',
      html: `
<h4>Как модель делится между картами</h4>
<ul>
  <li><b>Tensor parallel</b> (vLLM, SGLang, TensorRT-LLM): каждый слой режется на части, и все карты работают одновременно. Пропускная способность складывается, и генерация ускоряется почти пропорционально числу карт; калькулятор закладывает ×0.85 на связь. Обычно нужно 2, 4 или 8 карт, а количество голов внимания должно делиться на их число.</li>
  <li><b>Pipeline / разбиение по слоям</b> (llama.cpp, Ollama, LM Studio): одна карта держит первые слои, другая — следующие, и работают они по очереди. Памяти хватает на большую модель, но генерация не быстрее, чем на одной карте.</li>
</ul>
<p>Связь между картами важна для tensor parallel. На PCIe без NVLink две игровые карты дают меньший прирост, чем серверные с NVLink или Infinity Fabric. Для llama.cpp это почти не важно.</p>
<h4>Общая память (Mac, Ryzen AI Max, DGX Spark)</h4>
<p>CPU и GPU используют одну память, поэтому большие модели (70B–235B) помещаются в одну машину без связки видеокарт. Пропускная способность у таких систем ниже, чем у топовых GPU (273–1228 ГБ/с), а вычислительной мощности меньше, поэтому prefill длинных промптов медленный. Генерация при этом вполне быстрая, особенно у MoE-моделей. Калькулятор считает такие системы только по одной: объединять их по сети он не моделирует.</p>`,
    },
    {
      id: 'tools',
      title: 'Чем запускать',
      html: `
<table class="help-table">
  <thead><tr><th>Программа</th><th>Для кого</th><th>Формат</th></tr></thead>
  <tbody>
    <tr><td><b>LM Studio</b></td><td>новички, графический интерфейс, Windows/Mac/Linux</td><td>GGUF, MLX на Mac</td></tr>
    <tr><td><b>Ollama</b></td><td>простой запуск из консоли, API для других программ</td><td>GGUF</td></tr>
    <tr><td><b>llama.cpp</b></td><td>максимум настроек, CPU+GPU, любое железо</td><td>GGUF</td></tr>
    <tr><td><b>MLX</b> / mlx-lm</td><td>Apple Silicon, лучшая скорость на Mac</td><td>MLX (4/8 бит)</td></tr>
    <tr><td><b>vLLM</b>, <b>SGLang</b></td><td>серверы, много пользователей, tensor parallel</td><td>safetensors: BF16, FP8, AWQ, GPTQ, MXFP4</td></tr>
    <tr><td>TensorRT-LLM</td><td>максимальная производительность на NVIDIA</td><td>собственные движки, FP8/FP4</td></tr>
  </tbody>
</table>
<p><b>Где брать модели.</b> GGUF-версии популярных моделей ищите на Hugging Face по запросу «имя модели GGUF»: их выкладывают сами авторы моделей или известные квантизаторы (unsloth, bartowski и др.). В одном репозитории лежат файлы для всех квантизаций, выберите подходящий по размеру из калькулятора.</p>
<p>Для AMD используйте ROCm-сборки vLLM или llama.cpp (бэкенды HIP и Vulkan), для Intel Arc — llama.cpp с SYCL или Vulkan либо IPEX-LLM.</p>`,
    },
    {
      id: 'glossary',
      title: 'Глоссарий',
      html: `
<dl class="glossary">
  <dt>Параметры (B, млрд)</dt><dd>Число весов модели. 8B — 8 миллиардов.</dd>
  <dt>Токен</dt><dd>Единица текста для модели: часть слова, слово или знак.</dd>
  <dt>VRAM</dt><dd>Память видеокарты. Модель должна поместиться в неё целиком.</dd>
  <dt>Пропускная способность (ГБ/с)</dt><dd>Скорость чтения памяти. Главный фактор скорости генерации.</dd>
  <dt>TFLOPS</dt><dd>Триллионы операций в секунду. Здесь указан FP16 без разреженности; определяет скорость prefill.</dd>
  <dt>Dense / MoE</dt><dd>В dense-модели на каждый токен работают все параметры. В Mixture of Experts работает только часть «экспертов».</dd>
  <dt>Квантизация</dt><dd>Хранение весов меньшим числом бит (8, 4, 2) ради экономии памяти.</dd>
  <dt>GGUF</dt><dd>Формат файлов llama.cpp: модель и токенизатор в одном файле.</dd>
  <dt>safetensors</dt><dd>Стандартный формат весов на Hugging Face для PyTorch, vLLM и др.</dd>
  <dt>KV-кэш</dt><dd>Сохранённые ключи и значения внимания для всех токенов контекста, чтобы не пересчитывать их.</dd>
  <dt>GQA</dt><dd>Grouped-Query Attention: несколько голов внимания делят одну пару K/V. Уменьшает кэш.</dd>
  <dt>MLA</dt><dd>Multi-head Latent Attention (DeepSeek): кэш хранится в сжатом виде.</dd>
  <dt>Контекстное окно</dt><dd>Максимум токенов, которые модель видит одновременно.</dd>
  <dt>Prefill / decode</dt><dd>Обработка промпта и генерация ответа по токену.</dd>
  <dt>Tensor parallel</dt><dd>Деление каждого слоя между несколькими GPU, которые работают одновременно.</dd>
  <dt>Unified memory</dt><dd>Общая память CPU и GPU (Apple Silicon, Ryzen AI Max).</dd>
  <dt>Offload</dt><dd>Выгрузка части слоёв в оперативную память, когда VRAM не хватает. Работает медленно.</dd>
</dl>`,
    },
    {
      id: 'faq',
      title: 'Советы и частые вопросы',
      html: `
<h4>Модель не помещается. Что делать?</h4>
<ol>
  <li>Уменьшите контекст: часто 128k не нужны.</li>
  <li>Поставьте тип KV-кэша FP8/Q8.</li>
  <li>Выберите квантизацию ниже: Q5 → Q4 → IQ3.</li>
  <li>Возьмите модель меньшего размера или MoE-вариант.</li>
  <li>Если смиритесь с низкой скоростью, используйте частичную выгрузку в RAM (llama.cpp <code>-ngl</code>, у Ollama и LM Studio автоматически). Для MoE хорошо работает выгрузка экспертов на CPU (<code>--n-cpu-moe</code>).</li>
</ol>
<h4>Насколько точен расчёт?</h4>
<p>Память обычно сходится с реальностью в пределах ±10%. Скорость — ориентир: правильный порядок величин и честное сравнение карт между собой, но не обещание конкретной цифры.</p>
<h4>Почему vLLM занимает всю память?</h4>
<p>vLLM заранее резервирует <code>--gpu-memory-utilization</code> (по умолчанию 90%) под KV-кэш, чтобы обслуживать больше запросов. Это нормально. Калькулятор показывает минимум, нужный для запуска.</p>
<h4>Что выбрать для дома?</h4>
<ul>
  <li>Модели 7–14B в Q4 комфортно работают на картах с 12–16 ГБ.</li>
  <li>Модели 24–32B в Q4 работают на 24–32 ГБ (RTX 3090, 4090, 5090) или на Mac с 32+ ГБ.</li>
  <li>Модели 70B требуют двух карт по 24 ГБ или Mac с 64+ ГБ.</li>
  <li>MoE-модели (Qwen3-30B-A3B, gpt-oss-120b) отлично подходят для Mac и Ryzen AI Max: памяти там много, а активных параметров у таких моделей мало.</li>
</ul>
<h4>Б/у карты</h4>
<p>По соотношению цены и памяти популярны RTX 3090 (24 ГБ, ~936 ГБ/с) и серверные карты прошлых поколений. Учтите, что старые архитектуры (Pascal и старше) не поддерживают FP8 и часть современных ядер.</p>`,
    },
  ],

  en: [
    {
      id: 'start',
      title: 'Getting started',
      html: `
<p>The calculator answers two questions: <b>how much GPU memory a model needs</b> and <b>which GPUs can run it, and how fast</b>.</p>
<ol>
  <li><b>Pick a model.</b> Paste a Hugging Face ID (e.g. <code>Qwen/Qwen3-30B-A3B</code>) or a link and press “Load”, or just type the parameter count by hand.</li>
  <li><b>Pick a quantization.</b> If unsure, start with <code>Q4_K_M</code>: it is the most popular choice for running at home.</li>
  <li><b>Set the context</b>, i.e. how much text the model keeps in mind. Chat needs 8–16k; documents and code need 32k or more.</li>
  <li><b>Read the GPU table.</b> A green “1×” means the model fits on one card; yellow “2×”, “4×” means several cards are needed. “Decode” is the approximate reply speed.</li>
</ol>
<p>All settings are stored in the page URL, so you can share a link and the recipient sees the same calculation.</p>
<div class="tip"><b>Rule of thumb:</b> 1 billion parameters takes ~2 GB in FP16, ~1 GB in 8-bit and ~0.6 GB in Q4. An 8B model in Q4 is about 5 GB; 70B is about 42 GB.</div>`,
    },
    {
      id: 'basics',
      title: 'Where memory goes',
      html: `
<p>For a model to run fast, everything it needs must sit in GPU memory (VRAM). Memory goes to three things:</p>
<ul>
  <li><b>Weights.</b> The model itself, billions of numbers. Size = parameters × bits per parameter / 8. Model size and quantization matter most.</li>
  <li><b>KV cache.</b> The conversation’s working memory: for every context token the model keeps intermediate attention keys and values. It grows linearly with context length and concurrent requests, and at long context it can match or exceed the weights.</li>
  <li><b>Overhead.</b> CUDA/ROCm/Metal driver context, activation buffers and fragmentation, typically 0.5–2 GB per card.</li>
</ul>
<p>When memory runs out, the engine either refuses to load or (llama.cpp, Ollama, LM Studio) offloads some layers to system RAM. The model runs, but several times slower. The calculator does not model offloading: it shows what fits entirely in GPU memory.</p>
<h4>Why memory bandwidth matters</h4>
<p>To generate each token, all active weights must be read from memory. So reply speed is bound not by the GPU’s “compute power” but by how many gigabytes per second its memory can read. An RTX 4090 reads ~1 TB/s, a Mac M4 Max ~0.5 TB/s, regular desktop DDR5 ~0.08 TB/s.</p>`,
    },
    {
      id: 'model',
      title: 'Model and parameters',
      html: `
<h4>Loading from Hugging Face</h4>
<p>Accepts an <code>owner/model</code> ID or any huggingface.co link; HF search suggestions appear as you type. After loading, the calculator takes:</p>
<ul>
  <li>the exact parameter count from safetensors or GGUF metadata;</li>
  <li>the architecture from <code>config.json</code> (needed for the KV cache);</li>
  <li>the quantization from <code>quantization_config</code> or the name (<code>-AWQ</code>, <code>-FP8</code>, <code>Q4_K_M</code>…);</li>
  <li>the model’s maximum context.</li>
</ul>
<p>For GGUF repos without <code>config.json</code>, the architecture comes from the base model (the <code>base_model</code> field). If HF is unreachable, parameters are parsed from the name: <code>Llama-3.1-8B</code> → 8B, <code>Qwen3-30B-A3B</code> → 30B with 3B active, <code>Mixtral-8x7B</code> → ~47B.</p>
<h4>HF token</h4>
<p>Only needed for gated models such as Llama or Gemma: without it <code>config.json</code> is not served and the architecture is estimated from size. Create one in HF settings (Access Tokens, read access). It is stored in your browser’s localStorage and sent only to huggingface.co.</p>
<h4>Total parameters / Active parameters</h4>
<p><b>Total parameters</b> sets the weight size, i.e. how much memory is needed.</p>
<p><b>Active parameters</b> matter for <b>MoE</b> models (Mixture of Experts: Qwen3-30B-A3B, gpt-oss, DeepSeek, Mixtral). They have many “experts” but only a few work on each token. Memory is needed for all parameters, while speed depends only on the active ones. So a 30B MoE with 3B active replies almost as fast as a 3B model but takes memory like a 30B model.</p>
<p>For regular (dense) models leave the active field empty: it means “same as total”.</p>`,
    },
    {
      id: 'arch',
      title: 'Architecture',
      html: `
<p>These three numbers are only used for the KV cache. They are filled in automatically when loading from HF; edit them by hand if the model is gated or unknown.</p>
<ul>
  <li><b>Layers</b> (<code>num_hidden_layers</code>): number of transformer blocks. KV is stored for every layer.</li>
  <li><b>KV heads</b> (<code>num_key_value_heads</code>). Modern models use GQA: many attention heads (e.g. 32) but few key/value heads (usually 8). Fewer KV heads means a smaller cache. Older models without GQA store KV for every head, and their cache is 4–8× larger.</li>
  <li><b>Head dim</b> (<code>head_dim</code>, usually 64–256): the length of one head’s vector.</li>
</ul>
<p>Formula: KV = 2 (keys and values) × layers × KV heads × head dim × context × requests × bytes per number.</p>
<h4>Special cases (detected from config.json automatically)</h4>
<ul>
  <li><b>MLA</b> (DeepSeek V3/R1, Kimi K2) caches a compressed latent vector instead of full K and V, so the cache is several times smaller.</li>
  <li><b>Sliding window</b> (Gemma 2/3, gpt-oss): some layers only attend to the last N tokens, and their cache does not grow past the window.</li>
  <li><b>Hybrid models</b> (Qwen3-Next, Jamba, etc.): linear-attention or Mamba layers keep no KV, so the cache counts full-attention layers only.</li>
</ul>
<p>If the note says “architecture guessed from size”, the numbers come from a typical model of that size, and the KV cache may be off by 2–3×.</p>`,
    },
    {
      id: 'quant',
      title: 'Quantization',
      html: `
<p>Quantization stores weights with fewer bits. The model gets smaller and faster at the cost of some quality. The larger the model, the better it tolerates aggressive compression.</p>
<table class="help-table">
  <thead><tr><th>Type</th><th>Bits/weight</th><th>Used in</th><th>Quality</th></tr></thead>
  <tbody>
    <tr><td>FP32</td><td>32</td><td>training</td><td>reference, wasteful for inference</td></tr>
    <tr><td>BF16 / FP16</td><td>16</td><td>original weights, vLLM, SGLang</td><td>lossless</td></tr>
    <tr><td>FP8, INT8</td><td>8</td><td>vLLM/SGLang on Ada, Hopper, Blackwell, MI300+</td><td>practically lossless</td></tr>
    <tr><td>Q8_0</td><td>8.5</td><td>llama.cpp, Ollama, LM Studio</td><td>practically lossless</td></tr>
    <tr><td>Q6_K, Q5_K_M</td><td>5.5–6.6</td><td>GGUF</td><td>barely noticeable loss</td></tr>
    <tr><td><b>Q4_K_M</b></td><td>4.85</td><td>GGUF, Ollama default</td><td><b>best balance</b>, small loss</td></tr>
    <tr><td>AWQ, GPTQ (4-bit)</td><td>~4.25</td><td>vLLM, SGLang, TGI</td><td>close to Q4_K_M</td></tr>
    <tr><td>MXFP4, NVFP4</td><td>~4.25–4.5</td><td>gpt-oss, Blackwell, MI350</td><td>good if the model was trained or calibrated for it</td></tr>
    <tr><td>Q3_K, IQ3</td><td>3.4–4</td><td>GGUF</td><td>noticeable loss, worth it for 70B+</td></tr>
    <tr><td>Q2_K, IQ2, IQ1</td><td>1.6–3</td><td>GGUF</td><td>heavy loss, only for very large models</td></tr>
  </tbody>
</table>
<p><b>How to choose.</b> If memory allows, take Q6_K or Q8_0. The usual choice is Q4_K_M. If the model doesn’t fit, try a smaller model in Q4 first rather than a big one in Q2: a 14B in Q4 usually beats a 32B in Q2.</p>
<p><b>The format depends on the engine:</b> GGUF (Q*_K, IQ*) runs in llama.cpp, Ollama and LM Studio. AWQ, GPTQ and FP8 run in vLLM and SGLang. Macs also have MLX with 4- and 8-bit variants (similar in size to AWQ and Q8_0).</p>
<p>GGUF bits per weight are effective values, including scales and mixed layers, so they match real file sizes. The “Size by quantization” list under the memory cards shows the model size in every format; click a row to select that format.</p>`,
    },
    {
      id: 'ctx',
      title: 'Context, requests, KV cache',
      html: `
<h4>Context, tokens</h4>
<p>Context is how many tokens the model sees at once: system prompt, the whole conversation, attached documents and the reply itself. A token is a piece of a word; in English 1 token ≈ 0.75 words (other languages often need more tokens). 8k tokens is ~10 pages of text; 128k is a short book.</p>
<ul>
  <li>Chat and simple questions need 4–8k.</li>
  <li>RAG and document work need 16–32k.</li>
  <li>Agents, code and large files need 64–128k or more.</li>
</ul>
<p>The calculator reserves memory for the full context up front, as vLLM and llama.cpp do at startup (<code>--max-model-len</code>, <code>-c</code>). The loaded model's maximum context is shown below the field: there is no point going beyond it.</p>
<h4>Concurrent requests</h4>
<p>How many conversations are served at once. For personal use set 1. For a multi-user server the KV cache is multiplied by the number of requests, and total throughput grows because the weights are read once for everyone.</p>
<h4>KV cache type</h4>
<p>The KV cache can be compressed too:</p>
<ul>
  <li><b>FP16</b> is the default, lossless.</li>
  <li><b>FP8 / Q8</b> halves it with almost no loss: <code>--kv-cache-dtype fp8</code> in vLLM, <code>-ctk q8_0 -ctv q8_0</code> in llama.cpp, <code>OLLAMA_KV_CACHE_TYPE=q8_0</code> in Ollama.</li>
  <li><b>Q4</b> makes it 4× smaller but may hurt accuracy at long context.</li>
</ul>`,
    },
    {
      id: 'advanced',
      title: 'Advanced settings',
      html: `
<ul>
  <li><b>Overhead per GPU, GB</b> (default 1): memory used by neither weights nor cache, such as the CUDA/ROCm context, activation buffers and CUDA graphs. Added to <i>each</i> card. Use 2–3 GB for vLLM with large batches; 0.5 is enough for llama.cpp with a small context.</li>
  <li><b>Max GPUs</b>: how many cards you are willing to combine. If the model needs more, the table shows “does not fit”.</li>
  <li><b>Unified memory usable by GPU, %</b>: for Apple Silicon, AMD Ryzen AI Max, NVIDIA DGX Spark and Jetson. CPU and GPU share one memory pool, and the OS needs some of it too. macOS gives the GPU ~65–75% of RAM by default. You can raise the limit with <code>sudo sysctl iogpu.wired_limit_mb=&lt;MB&gt;</code>, but leave the system at least 8 GB.</li>
  <li><b>Memory efficiency, %</b> (default 60): the share of rated bandwidth actually achieved during decoding. Well-optimized engines on NVIDIA reach 70–85%; Mac, AMD and Intel are more often at 50–65%. Only affects the speed estimate.</li>
</ul>`,
    },
    {
      id: 'results',
      title: 'Reading the results',
      html: `
<h4>Memory cards</h4>
<p>The cards show weights, KV cache, overhead and the total for a single GPU. The colored bar below shows what takes the most space. If the KV cache is large, shorten the context or pick the FP8 KV type.</p>
<h4>GPU table</h4>
<ul>
  <li><b>Memory</b>: one card’s memory. For unified-memory systems the full amount is shown, while the calculation uses the share from the settings.</li>
  <li><b>Needed</b>: the minimum number of cards. Green means one card, yellow means several, red means it does not fit even at the maximum. The “TP N×” line below shows the nearest power of two: the card count vLLM and SGLang need for tensor parallel.</li>
  <li><b>Load</b>: how full the cards’ memory will be. Above ~90% there is little headroom and the engine may fail to start, so leave some margin.</li>
  <li><b>Decode, tok/s</b>: how fast text appears for one request. With several requests, the “Σ” line shows total throughput across all requests.</li>
  <li><b>Prefill, tok/s</b>: how fast the prompt is “read” before the reply starts.</li>
</ul>
<p>The filters keep the vendors and device classes you want: consumer, workstation, datacenter, unified memory. “Only fitting” hides devices the model doesn’t fit on. Click any column header to sort.</p>
<p>The <span class="prelim-demo">prelim</span> badge means the device is only announced or just shipping, and its specs may change.</p>`,
    },
    {
      id: 'speed',
      title: 'Speed: decode and prefill',
      html: `
<p>LLM inference has two phases with different bottlenecks:</p>
<ul>
  <li><b>Prefill</b>: processing the prompt. All tokens are computed in parallel, so this phase is compute-bound (TFLOPS). It sets how long you wait for the first word: a 10k-token prompt at 2000 tok/s takes 5 seconds.</li>
  <li><b>Decode</b>: tokens are produced one at a time, and each one reads all active weights and the KV cache. This phase is bound by memory bandwidth.</li>
</ul>
<h4>What speed feels comfortable</h4>
<ul>
  <li><b>Under 5 tok/s</b> is slower than reading speed, fine only for background jobs.</li>
  <li><b>10–20 tok/s</b> is comfortable for chat.</li>
  <li><b>30+ tok/s</b> is fast, and needed for agents and code, where the model writes a lot.</li>
</ul>
<p>Reasoning models emit thousands of hidden tokens before answering, so speed matters even more for them.</p>
<p>The estimates are an upper bound for a well-tuned engine. In practice expect 10–40% less due to drivers, kernels, context length and other factors. Longer context also slows decoding, because the KV cache is read on every token.</p>`,
    },
    {
      id: 'multigpu',
      title: 'Multiple GPUs and Macs',
      html: `
<h4>How a model is split across cards</h4>
<ul>
  <li><b>Tensor parallel</b> (vLLM, SGLang, TensorRT-LLM): every layer is sliced and all cards work simultaneously. Bandwidth adds up, and decoding speeds up almost linearly with the number of cards; the calculator assumes ×0.85 for communication. Usually requires 2, 4 or 8 cards, and the number of attention heads must divide evenly between them.</li>
  <li><b>Pipeline / layer split</b> (llama.cpp, Ollama, LM Studio): one card holds the first layers, another holds the next, and they take turns. Memory is enough for a large model, but decoding is no faster than on a single card.</li>
</ul>
<p>The interconnect matters for tensor parallel. Over PCIe without NVLink, two consumer cards gain less than datacenter cards with NVLink or Infinity Fabric. For llama.cpp it barely matters.</p>
<h4>Unified memory (Mac, Ryzen AI Max, DGX Spark)</h4>
<p>CPU and GPU share one memory, so large models (70B–235B) fit in a single machine without linking GPUs. These systems have lower bandwidth than top GPUs (273–1228 GB/s) and less compute, so prefill of long prompts is slow. Decoding is still quite fast, especially for MoE models. The calculator treats such systems one at a time: clustering them over a network is not modeled.</p>`,
    },
    {
      id: 'tools',
      title: 'What to run it with',
      html: `
<table class="help-table">
  <thead><tr><th>Software</th><th>For whom</th><th>Format</th></tr></thead>
  <tbody>
    <tr><td><b>LM Studio</b></td><td>beginners, GUI, Windows/Mac/Linux</td><td>GGUF, MLX on Mac</td></tr>
    <tr><td><b>Ollama</b></td><td>simple CLI, API for other apps</td><td>GGUF</td></tr>
    <tr><td><b>llama.cpp</b></td><td>maximum control, CPU+GPU, any hardware</td><td>GGUF</td></tr>
    <tr><td><b>MLX</b> / mlx-lm</td><td>Apple Silicon, best speed on Mac</td><td>MLX (4/8-bit)</td></tr>
    <tr><td><b>vLLM</b>, <b>SGLang</b></td><td>servers, many users, tensor parallel</td><td>safetensors: BF16, FP8, AWQ, GPTQ, MXFP4</td></tr>
    <tr><td>TensorRT-LLM</td><td>maximum performance on NVIDIA</td><td>own engines, FP8/FP4</td></tr>
  </tbody>
</table>
<p><b>Where to get models.</b> Search Hugging Face for “model name GGUF”: GGUF builds of popular models are published by the model authors or well-known quantizers (unsloth, bartowski and others). One repo holds files for every quantization; pick the one whose size fits according to the calculator.</p>
<p>On AMD use ROCm builds of vLLM or llama.cpp (HIP and Vulkan backends); on Intel Arc use llama.cpp with SYCL or Vulkan, or IPEX-LLM.</p>`,
    },
    {
      id: 'glossary',
      title: 'Glossary',
      html: `
<dl class="glossary">
  <dt>Parameters (B)</dt><dd>Number of model weights. 8B is 8 billion.</dd>
  <dt>Token</dt><dd>A unit of text for the model: part of a word, a word or a symbol.</dd>
  <dt>VRAM</dt><dd>GPU memory. The model must fit in it entirely.</dd>
  <dt>Bandwidth (GB/s)</dt><dd>Memory read speed. The main factor in decode speed.</dd>
  <dt>TFLOPS</dt><dd>Trillions of operations per second. Shown here as dense FP16 (no sparsity); sets prefill speed.</dd>
  <dt>Dense / MoE</dt><dd>In a dense model all parameters work on every token. In a Mixture of Experts only some “experts” do.</dd>
  <dt>Quantization</dt><dd>Storing weights with fewer bits (8, 4, 2) to save memory.</dd>
  <dt>GGUF</dt><dd>llama.cpp file format: model and tokenizer in one file.</dd>
  <dt>safetensors</dt><dd>The standard weight format on Hugging Face for PyTorch, vLLM, etc.</dd>
  <dt>KV cache</dt><dd>Stored attention keys and values for every context token, so they are not recomputed.</dd>
  <dt>GQA</dt><dd>Grouped-Query Attention: several attention heads share one K/V pair. Shrinks the cache.</dd>
  <dt>MLA</dt><dd>Multi-head Latent Attention (DeepSeek): the cache is stored compressed.</dd>
  <dt>Context window</dt><dd>The maximum number of tokens the model sees at once.</dd>
  <dt>Prefill / decode</dt><dd>Processing the prompt and generating the reply token by token.</dd>
  <dt>Tensor parallel</dt><dd>Splitting each layer across several GPUs that work simultaneously.</dd>
  <dt>Unified memory</dt><dd>Memory shared by CPU and GPU (Apple Silicon, Ryzen AI Max).</dd>
  <dt>Offload</dt><dd>Moving some layers to system RAM when VRAM runs out. Slow.</dd>
</dl>`,
    },
    {
      id: 'faq',
      title: 'Tips and FAQ',
      html: `
<h4>The model doesn’t fit. What now?</h4>
<ol>
  <li>Shorten the context: you often don’t need 128k.</li>
  <li>Set the KV cache type to FP8/Q8.</li>
  <li>Pick a lower quantization: Q5 → Q4 → IQ3.</li>
  <li>Use a smaller model or an MoE variant.</li>
  <li>If you can live with low speed, use partial offload to RAM (llama.cpp <code>-ngl</code>, automatic in Ollama and LM Studio). For MoE, offloading experts to the CPU (<code>--n-cpu-moe</code>) works well.</li>
</ol>
<h4>How accurate is it?</h4>
<p>Memory usually matches reality within ±10%. Speed is a guide: the right order of magnitude and a fair comparison between cards, not a promise of an exact number.</p>
<h4>Why does vLLM take all the memory?</h4>
<p>vLLM pre-allocates <code>--gpu-memory-utilization</code> (90% by default) for the KV cache to serve more requests. That is normal. The calculator shows the minimum needed to start.</p>
<h4>What to choose for home?</h4>
<ul>
  <li>7–14B models in Q4 run comfortably on 12–16 GB cards.</li>
  <li>24–32B models in Q4 run on 24–32 GB (RTX 3090, 4090, 5090) or a Mac with 32+ GB.</li>
  <li>70B models need two 24 GB cards or a Mac with 64+ GB.</li>
  <li>MoE models (Qwen3-30B-A3B, gpt-oss-120b) are great on Macs and Ryzen AI Max: there is plenty of memory, and these models have few active parameters.</li>
</ul>
<h4>Used cards</h4>
<p>For memory per dollar, the RTX 3090 (24 GB, ~936 GB/s) and previous-generation datacenter cards are popular. Note that old architectures (Pascal and older) lack FP8 and some modern kernels.</p>`,
    },
  ],
};

export function helpSection(lang, id) {
  const list = HELP[lang] || HELP.en;
  return list.find((s) => s.id === id) || list[0];
}
