// GPU / accelerator database + fitting and speed estimation.
// vram: GB (GiB for GDDR/HBM/unified), bw: memory bandwidth GB/s,
// tflops: approx. dense FP16 matrix throughput (tensor/matrix cores, FP16 accumulate where it applies).
// Unified-memory devices list total system memory; only a fraction is usable by the GPU.
// prelim: announced/early hardware whose final specs may still change.
// Specs re-checked against vendor pages in December 2026. Apple GPU TFLOPS for M5/M6 are
// estimates (Apple publishes no FP16 figures; M5 added matrix "neural accelerators" to the GPU).

export const VENDORS = {
  nvidia: 'NVIDIA',
  amd: 'AMD',
  apple: 'Apple',
  intel: 'Intel',
};

const g = (vendor, segment, id, name, vram, bw, tflops, year, extra = {}) =>
  ({ vendor, segment, id, name, vram, bw, tflops, year, ...extra });
const PRELIM = { prelim: true };

export const GPUS = [
  // ── NVIDIA GeForce ─────────────────────────────────────────────
  g('nvidia', 'consumer', 'rtx-2060', 'RTX 2060', 6, 336, 52, 2019),
  g('nvidia', 'consumer', 'rtx-2060-12', 'RTX 2060 12GB', 12, 336, 57, 2021),
  g('nvidia', 'consumer', 'rtx-2070', 'RTX 2070', 8, 448, 60, 2018),
  g('nvidia', 'consumer', 'rtx-2080', 'RTX 2080', 8, 448, 81, 2018),
  g('nvidia', 'consumer', 'rtx-2080-ti', 'RTX 2080 Ti', 11, 616, 108, 2018),
  g('nvidia', 'consumer', 'titan-rtx', 'TITAN RTX', 24, 672, 130, 2018),
  g('nvidia', 'consumer', 'rtx-3050', 'RTX 3050 8GB', 8, 224, 36, 2022),
  g('nvidia', 'consumer', 'rtx-3060-8', 'RTX 3060 8GB', 8, 240, 51, 2022),
  g('nvidia', 'consumer', 'rtx-3060-12', 'RTX 3060 12GB', 12, 360, 51, 2021),
  g('nvidia', 'consumer', 'rtx-3060-ti', 'RTX 3060 Ti', 8, 448, 65, 2020),
  g('nvidia', 'consumer', 'rtx-3070', 'RTX 3070', 8, 448, 81, 2020),
  g('nvidia', 'consumer', 'rtx-3070-ti', 'RTX 3070 Ti', 8, 608, 87, 2021),
  g('nvidia', 'consumer', 'rtx-3080-10', 'RTX 3080 10GB', 10, 760, 119, 2020),
  g('nvidia', 'consumer', 'rtx-3080-12', 'RTX 3080 12GB', 12, 912, 122, 2022),
  g('nvidia', 'consumer', 'rtx-3080-ti', 'RTX 3080 Ti', 12, 912, 136, 2021),
  g('nvidia', 'consumer', 'rtx-3090', 'RTX 3090', 24, 936, 142, 2020),
  g('nvidia', 'consumer', 'rtx-3090-ti', 'RTX 3090 Ti', 24, 1008, 160, 2022),
  g('nvidia', 'consumer', 'rtx-4060', 'RTX 4060', 8, 272, 60, 2023),
  g('nvidia', 'consumer', 'rtx-4060-ti-8', 'RTX 4060 Ti 8GB', 8, 288, 88, 2023),
  g('nvidia', 'consumer', 'rtx-4060-ti-16', 'RTX 4060 Ti 16GB', 16, 288, 88, 2023),
  g('nvidia', 'consumer', 'rtx-4070', 'RTX 4070', 12, 504, 117, 2023),
  g('nvidia', 'consumer', 'rtx-4070-super', 'RTX 4070 SUPER', 12, 504, 142, 2024),
  g('nvidia', 'consumer', 'rtx-4070-ti', 'RTX 4070 Ti', 12, 504, 160, 2023),
  g('nvidia', 'consumer', 'rtx-4070-ti-super', 'RTX 4070 Ti SUPER', 16, 672, 176, 2024),
  g('nvidia', 'consumer', 'rtx-4080', 'RTX 4080', 16, 717, 195, 2022),
  g('nvidia', 'consumer', 'rtx-4080-super', 'RTX 4080 SUPER', 16, 736, 209, 2024),
  g('nvidia', 'consumer', 'rtx-4090', 'RTX 4090', 24, 1008, 330, 2022),
  g('nvidia', 'consumer', 'rtx-5050', 'RTX 5050', 8, 320, 53, 2025),
  g('nvidia', 'consumer', 'rtx-5060', 'RTX 5060', 8, 448, 77, 2025),
  g('nvidia', 'consumer', 'rtx-5060-ti-8', 'RTX 5060 Ti 8GB', 8, 448, 95, 2025),
  g('nvidia', 'consumer', 'rtx-5060-ti-16', 'RTX 5060 Ti 16GB', 16, 448, 95, 2025),
  g('nvidia', 'consumer', 'rtx-5070', 'RTX 5070', 12, 672, 123, 2025),
  g('nvidia', 'consumer', 'rtx-5070-ti', 'RTX 5070 Ti', 16, 896, 176, 2025),
  g('nvidia', 'consumer', 'rtx-5080', 'RTX 5080', 16, 960, 225, 2025),
  g('nvidia', 'consumer', 'rtx-5090', 'RTX 5090', 32, 1792, 419, 2025),

  // ── NVIDIA workstation ─────────────────────────────────────────
  g('nvidia', 'workstation', 'rtx-a4000', 'RTX A4000', 16, 448, 77, 2021),
  g('nvidia', 'workstation', 'rtx-a5000', 'RTX A5000', 24, 768, 111, 2021),
  g('nvidia', 'workstation', 'rtx-a6000', 'RTX A6000', 48, 768, 155, 2020),
  g('nvidia', 'workstation', 'rtx-4000-ada', 'RTX 4000 Ada', 20, 360, 107, 2023),
  g('nvidia', 'workstation', 'rtx-5000-ada', 'RTX 5000 Ada', 32, 576, 261, 2023),
  g('nvidia', 'workstation', 'rtx-6000-ada', 'RTX 6000 Ada', 48, 960, 364, 2022),
  g('nvidia', 'workstation', 'rtx-pro-2000-bw', 'RTX PRO 2000 Blackwell', 16, 288, 68, 2025),
  g('nvidia', 'workstation', 'rtx-pro-4000-bw-sff', 'RTX PRO 4000 Blackwell SFF', 24, 432, 96, 2025),
  g('nvidia', 'workstation', 'rtx-pro-4000-bw', 'RTX PRO 4000 Blackwell', 24, 672, 161, 2025),
  g('nvidia', 'workstation', 'rtx-pro-4500-bw', 'RTX PRO 4500 Blackwell', 32, 896, 211, 2025),
  g('nvidia', 'workstation', 'rtx-pro-5000-bw', 'RTX PRO 5000 Blackwell 48GB', 48, 1344, 268, 2025),
  g('nvidia', 'workstation', 'rtx-pro-5000-bw-72', 'RTX PRO 5000 Blackwell 72GB', 72, 1344, 268, 2025),
  g('nvidia', 'workstation', 'rtx-pro-6000-bw-maxq', 'RTX PRO 6000 Blackwell Max-Q', 96, 1792, 439, 2025),
  g('nvidia', 'workstation', 'rtx-pro-6000-bw', 'RTX PRO 6000 Blackwell', 96, 1792, 503, 2025),
  // GPU HBM only; the extra 496 GB of CPU LPDDR5X (396 GB/s) is not modelled
  g('nvidia', 'workstation', 'dgx-station-gb300', 'DGX Station GB300 (GPU HBM)', 252, 7100, 2250, 2026),
  // ── NVIDIA datacenter ──────────────────────────────────────────
  g('nvidia', 'datacenter', 'p40', 'Tesla P40', 24, 347, 12, 2016),
  g('nvidia', 'datacenter', 'p100', 'Tesla P100 16GB', 16, 732, 19, 2016),
  g('nvidia', 'datacenter', 't4', 'Tesla T4', 16, 320, 65, 2018),
  g('nvidia', 'datacenter', 'v100-16', 'V100 16GB', 16, 900, 125, 2017),
  g('nvidia', 'datacenter', 'v100-32', 'V100 32GB', 32, 900, 125, 2018),
  g('nvidia', 'datacenter', 'a10', 'A10', 24, 600, 125, 2021),
  g('nvidia', 'datacenter', 'a40', 'A40', 48, 696, 150, 2020),
  g('nvidia', 'datacenter', 'a100-40', 'A100 40GB', 40, 1555, 312, 2020),
  g('nvidia', 'datacenter', 'a100-80', 'A100 80GB', 80, 2039, 312, 2020),
  g('nvidia', 'datacenter', 'l4', 'L4', 24, 300, 121, 2023),
  g('nvidia', 'datacenter', 'l40s', 'L40S', 48, 864, 362, 2023),
  g('nvidia', 'datacenter', 'h100-pcie', 'H100 PCIe', 80, 2000, 756, 2022),
  g('nvidia', 'datacenter', 'h100-sxm', 'H100 SXM', 80, 3350, 989, 2022),
  g('nvidia', 'datacenter', 'h100-nvl', 'H100 NVL', 94, 3900, 835, 2023),
  g('nvidia', 'datacenter', 'h200-nvl', 'H200 NVL', 141, 4800, 835, 2024),
  g('nvidia', 'datacenter', 'h200', 'H200 SXM', 141, 4800, 989, 2024),
  g('nvidia', 'datacenter', 'gh200', 'GH200 (GPU part)', 96, 4000, 989, 2024),
  g('nvidia', 'datacenter', 'b200', 'B200', 180, 8000, 2250, 2025),
  g('nvidia', 'datacenter', 'gb200', 'GB200 (per GPU)', 186, 8000, 2500, 2025),
  g('nvidia', 'datacenter', 'b300', 'B300 (Blackwell Ultra)', 288, 8000, 2250, 2025),
  // NVIDIA lowered Rubin's bandwidth target from 22 TB/s; FP16 dense not published yet
  g('nvidia', 'datacenter', 'rubin', 'Rubin (R200)', 288, 19200, 4000, 2026, PRELIM),
  g('nvidia', 'unified', 'dgx-spark', 'DGX Spark (GB10) 128GB', 128, 273, 125, 2025),
  g('nvidia', 'unified', 'jetson-agx-thor', 'Jetson AGX Thor 128GB', 128, 273, 259, 2025),
  g('nvidia', 'unified', 'jetson-agx-orin-64', 'Jetson AGX Orin 64GB', 64, 205, 43, 2023),

  // ── AMD Radeon ─────────────────────────────────────────────────
  g('amd', 'consumer', 'rx-6700-xt', 'RX 6700 XT', 12, 384, 26, 2021),
  g('amd', 'consumer', 'rx-6800', 'RX 6800', 16, 512, 32, 2020),
  g('amd', 'consumer', 'rx-6800-xt', 'RX 6800 XT', 16, 512, 41, 2020),
  g('amd', 'consumer', 'rx-6900-xt', 'RX 6900 XT', 16, 512, 46, 2020),
  g('amd', 'consumer', 'rx-7600', 'RX 7600', 8, 288, 43, 2023),
  g('amd', 'consumer', 'rx-7600-xt', 'RX 7600 XT', 16, 288, 45, 2024),
  g('amd', 'consumer', 'rx-7700-xt', 'RX 7700 XT', 12, 432, 70, 2023),
  g('amd', 'consumer', 'rx-7800-xt', 'RX 7800 XT', 16, 624, 75, 2023),
  g('amd', 'consumer', 'rx-7900-gre', 'RX 7900 GRE', 16, 576, 92, 2023),
  g('amd', 'consumer', 'rx-7900-xt', 'RX 7900 XT', 20, 800, 103, 2022),
  g('amd', 'consumer', 'rx-7900-xtx', 'RX 7900 XTX', 24, 960, 123, 2022),
  g('amd', 'consumer', 'rx-9050', 'RX 9050 8GB', 8, 288, 43, 2026),
  g('amd', 'consumer', 'rx-9060-xt-8', 'RX 9060 XT 8GB', 8, 320, 103, 2025),
  g('amd', 'consumer', 'rx-9060-xt-16', 'RX 9060 XT 16GB', 16, 320, 103, 2025),
  g('amd', 'consumer', 'rx-9070-gre', 'RX 9070 GRE', 12, 432, 137, 2025),
  g('amd', 'consumer', 'rx-9070', 'RX 9070', 16, 640, 145, 2025),
  g('amd', 'consumer', 'rx-9070-xt', 'RX 9070 XT', 16, 640, 195, 2025),

  // ── AMD workstation / datacenter / APU ─────────────────────────
  g('amd', 'workstation', 'w7800', 'Radeon PRO W7800', 32, 576, 90, 2023),
  g('amd', 'workstation', 'w7900', 'Radeon PRO W7900', 48, 864, 122, 2023),
  g('amd', 'workstation', 'r9700', 'Radeon AI PRO R9700', 32, 640, 191, 2025),
  g('amd', 'datacenter', 'mi100', 'Instinct MI100', 32, 1229, 184, 2020),
  g('amd', 'datacenter', 'mi210', 'Instinct MI210', 64, 1638, 181, 2022),
  g('amd', 'datacenter', 'mi250x', 'Instinct MI250X', 128, 3277, 383, 2021),
  g('amd', 'datacenter', 'mi300x', 'Instinct MI300X', 192, 5300, 1307, 2023),
  g('amd', 'datacenter', 'mi325x', 'Instinct MI325X', 256, 6000, 1307, 2024),
  g('amd', 'datacenter', 'mi350x', 'Instinct MI350X', 288, 8000, 2300, 2025),
  g('amd', 'datacenter', 'mi355x', 'Instinct MI355X', 288, 8000, 2500, 2025),
  // MI400 family: AMD first projected 19.6 TB/s, product pages now list 23.3 TB/s
  g('amd', 'datacenter', 'mi450x', 'Instinct MI450X', 288, 23300, 10000, 2026, PRELIM),
  g('amd', 'datacenter', 'mi455x', 'Instinct MI455X', 432, 23300, 10000, 2026, PRELIM),
  g('amd', 'unified', 'strix-halo-64', 'Ryzen AI Max+ 395 64GB', 64, 256, 59, 2025),
  g('amd', 'unified', 'strix-halo-128', 'Ryzen AI Max+ 395 128GB', 128, 256, 59, 2025),
  g('amd', 'unified', 'ryzen-ai-max-495-192', 'Ryzen AI Max+ PRO 495 192GB', 192, 273, 62, 2026),

  // ── Apple Silicon (unified memory) ─────────────────────────────
  g('apple', 'unified', 'm1-16', 'M1 16GB', 16, 68, 2.6, 2020),
  g('apple', 'unified', 'm1-pro-32', 'M1 Pro 32GB', 32, 200, 5.2, 2021),
  g('apple', 'unified', 'm1-max-32', 'M1 Max 32GB', 32, 400, 10.4, 2021),
  g('apple', 'unified', 'm1-max-64', 'M1 Max 64GB', 64, 400, 10.4, 2021),
  g('apple', 'unified', 'm1-ultra-64', 'M1 Ultra 64GB', 64, 800, 21, 2022),
  g('apple', 'unified', 'm1-ultra-128', 'M1 Ultra 128GB', 128, 800, 21, 2022),
  g('apple', 'unified', 'm2-24', 'M2 24GB', 24, 100, 3.6, 2022),
  g('apple', 'unified', 'm2-pro-32', 'M2 Pro 32GB', 32, 200, 6.8, 2023),
  g('apple', 'unified', 'm2-max-64', 'M2 Max 64GB', 64, 400, 13.6, 2023),
  g('apple', 'unified', 'm2-max-96', 'M2 Max 96GB', 96, 400, 13.6, 2023),
  g('apple', 'unified', 'm2-ultra-64', 'M2 Ultra 64GB', 64, 800, 27, 2023),
  g('apple', 'unified', 'm2-ultra-128', 'M2 Ultra 128GB', 128, 800, 27, 2023),
  g('apple', 'unified', 'm2-ultra-192', 'M2 Ultra 192GB', 192, 800, 27, 2023),
  g('apple', 'unified', 'm3-24', 'M3 24GB', 24, 100, 4.1, 2023),
  g('apple', 'unified', 'm3-pro-36', 'M3 Pro 36GB', 36, 150, 7.4, 2023),
  g('apple', 'unified', 'm3-max-36', 'M3 Max 36GB (30c)', 36, 300, 12.3, 2023),
  g('apple', 'unified', 'm3-max-64', 'M3 Max 64GB', 64, 400, 16.4, 2023),
  g('apple', 'unified', 'm3-max-128', 'M3 Max 128GB', 128, 400, 16.4, 2023),
  g('apple', 'unified', 'm3-ultra-96', 'M3 Ultra 96GB', 96, 819, 28, 2025),
  g('apple', 'unified', 'm3-ultra-256', 'M3 Ultra 256GB', 256, 819, 33, 2025),
  g('apple', 'unified', 'm3-ultra-512', 'M3 Ultra 512GB', 512, 819, 33, 2025),
  g('apple', 'unified', 'm4-32', 'M4 32GB', 32, 120, 4.3, 2024),
  g('apple', 'unified', 'm4-pro-24', 'M4 Pro 24GB', 24, 273, 9.2, 2024),
  g('apple', 'unified', 'm4-pro-48', 'M4 Pro 48GB', 48, 273, 9.2, 2024),
  g('apple', 'unified', 'm4-pro-64', 'M4 Pro 64GB', 64, 273, 9.2, 2024),
  g('apple', 'unified', 'm4-max-36', 'M4 Max 36GB (32c)', 36, 410, 14.7, 2024),
  g('apple', 'unified', 'm4-max-48', 'M4 Max 48GB', 48, 546, 18.4, 2024),
  g('apple', 'unified', 'm4-max-64', 'M4 Max 64GB', 64, 546, 18.4, 2024),
  g('apple', 'unified', 'm4-max-128', 'M4 Max 128GB', 128, 546, 18.4, 2024),
  g('apple', 'unified', 'm5-16', 'M5 16GB', 16, 153, 16, 2025),
  g('apple', 'unified', 'm5-32', 'M5 32GB', 32, 153, 16, 2025),
  g('apple', 'unified', 'm5-pro-24', 'M5 Pro 24GB', 24, 307, 32, 2026),
  g('apple', 'unified', 'm5-pro-48', 'M5 Pro 48GB', 48, 307, 32, 2026),
  g('apple', 'unified', 'm5-pro-64', 'M5 Pro 64GB', 64, 307, 32, 2026),
  g('apple', 'unified', 'm5-max-36', 'M5 Max 36GB (32c)', 36, 460, 51, 2026),
  g('apple', 'unified', 'm5-max-48', 'M5 Max 48GB', 48, 614, 64, 2026),
  g('apple', 'unified', 'm5-max-64', 'M5 Max 64GB', 64, 614, 64, 2026),
  g('apple', 'unified', 'm5-max-128', 'M5 Max 128GB', 128, 614, 64, 2026),
  g('apple', 'unified', 'm5-ultra-256', 'M5 Ultra 256GB', 256, 1228, 128, 2026),
  g('apple', 'unified', 'm5-ultra-512', 'M5 Ultra 512GB', 512, 1228, 128, 2026),
  g('apple', 'unified', 'm6-16', 'M6 16GB', 16, 153, 20, 2026),
  g('apple', 'unified', 'm6-32', 'M6 32GB', 32, 170, 20, 2026),

  // ── Intel ──────────────────────────────────────────────────────
  g('intel', 'consumer', 'arc-a750', 'Arc A750', 8, 512, 115, 2022),
  g('intel', 'consumer', 'arc-a770-16', 'Arc A770 16GB', 16, 560, 131, 2022),
  g('intel', 'consumer', 'arc-b570', 'Arc B570', 10, 380, 101, 2025),
  g('intel', 'consumer', 'arc-b580', 'Arc B580', 12, 456, 117, 2024),
  g('intel', 'workstation', 'arc-pro-b50', 'Arc Pro B50', 16, 224, 85, 2025),
  g('intel', 'workstation', 'arc-pro-b60', 'Arc Pro B60', 24, 456, 98, 2025),
  g('intel', 'workstation', 'arc-pro-b65', 'Arc Pro B65', 32, 608, 98, 2026),
  g('intel', 'workstation', 'arc-pro-b70', 'Arc Pro B70', 32, 608, 184, 2026),
  g('intel', 'datacenter', 'max-1100', 'Data Center GPU Max 1100', 48, 1229, 352, 2023),
  g('intel', 'datacenter', 'gaudi3', 'Gaudi 3', 128, 3700, 1835, 2024),
];

const nextPow2 = (n) => 2 ** Math.ceil(Math.log2(n));

/**
 * How many cards of `gpu` are needed for the model.
 * need: { weights: bytes, kv: bytes, overheadGiB: per-GPU runtime overhead }
 * @returns {{count:number|null, usableGiB:number, perGpuGiB:number, tpCount:number|null}}
 */
export function fitGpu(need, gpu, { maxGpus = 8, unifiedFraction = 0.75 } = {}) {
  const GiB = 1024 ** 3;
  const unified = gpu.segment === 'unified';
  const usableGiB = unified ? gpu.vram * unifiedFraction : gpu.vram;
  const modelGiB = (need.weights + need.kv) / GiB;
  const overhead = need.overheadGiB ?? 0;
  const limit = unified ? 1 : maxGpus;

  for (let n = 1; n <= limit; n++) {
    const perGpuGiB = modelGiB / n + overhead;
    if (perGpuGiB <= usableGiB) return { count: n, usableGiB, perGpuGiB, tpCount: nextPow2(n) };
  }
  return { count: null, usableGiB, perGpuGiB: modelGiB + overhead, tpCount: null };
}

/**
 * Rough throughput. Decode reads all active weights + this sequence's KV once per step
 * (memory bound) and does 2·active FLOPs per token (compute bound) — take the slower.
 * Prefill is compute bound.
 * @returns {{decode:number, decodeTotal:number, prefill:number}} tokens/s
 */
export function estimateSpeed(
  { activeParams, bpw, kvBytesPerSeq = 0, batch = 1 },
  gpu, count = 1,
  { efficiency = 0.6, tpScaling = 0.85, mfu = 0.4 } = {},
) {
  const scale = count > 1 ? count * tpScaling : 1;
  const bw = gpu.bw * 1e9 * efficiency * scale;
  const flops = gpu.tflops * 1e12 * mfu * scale;
  const bytesPerStep = (activeParams * bpw) / 8 + batch * kvBytesPerSeq;
  const tMem = bytesPerStep / bw;
  const tCompute = (2 * activeParams * batch) / flops;
  const step = Math.max(tMem, tCompute);
  return {
    decode: 1 / step,
    decodeTotal: batch / step,
    prefill: flops / (2 * activeParams),
  };
}
