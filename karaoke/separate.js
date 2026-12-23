/* Encore: split a song into the singer's voice and the backing music, in the browser.
   AI split: Meta's HTDemucs model (MIT) run with ONNX Runtime Web (MIT), using the
   demucs-web helpers (MIT, vendored in ./vendor/demucs-web). The audio never leaves the
   computer; only the model file is downloaded once and kept in the browser's cache.
   Quick split: removes whatever is mixed in the centre (usually the lead vocal). */
import { CONSTANTS, prepareModelInput, standaloneMask, standaloneIspec } from './vendor/demucs-web/index.js';

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.webgpu.min.mjs';
export const MODEL_URL = CONSTANTS.DEFAULT_MODEL_URL;
export const MODEL_MB = 172;
const CACHE = 'encore-models-v1';
const SEG = CONSTANTS.TRAINING_SAMPLES;

let ortP = null, sessP = null;
export let backend = null; // 'webgpu' | 'wasm'

export const hasWebGPU = () => typeof navigator !== 'undefined' && !!navigator.gpu;
let gpuP = null;
export const gpuReady = () => gpuP || (gpuP = (async () => { try { return !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch (e) { return false; } })());

async function getOrt() {
  if (!ortP) ortP = import(ORT_URL).then(m => {
    const ort = m.default || m;
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
    return ort;
  });
  return ortP;
}

export async function modelCached() {
  try { const c = await caches.open(CACHE); return !!(await c.match(MODEL_URL)); } catch (e) { return false; }
}

async function getModelBytes(onDownload) {
  let cache = null;
  try { cache = await caches.open(CACHE); const hit = await cache.match(MODEL_URL); if (hit) return await hit.arrayBuffer(); } catch (e) { cache = null; }
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error('Model download failed (' + res.status + ')');
  const total = +res.headers.get('Content-Length') || MODEL_MB * 1e6;
  const reader = res.body.getReader(), parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    onDownload && onDownload(got, total);
  }
  const buf = new Uint8Array(got); let o = 0;
  for (const p of parts) { buf.set(p, o); o += p.length; }
  if (cache) { try { await cache.put(MODEL_URL, new Response(buf.buffer, { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { } }
  return buf.buffer;
}

async function getSession(onDownload, onStatus) {
  if (sessP) return sessP;
  sessP = (async () => {
    const ort = await getOrt();
    onStatus && onStatus('Getting the AI model\u2026');
    const bytes = await getModelBytes(onDownload);
    onStatus && onStatus('Starting the AI model\u2026');
    if (await gpuReady()) {
      try {
        const s = await ort.InferenceSession.create(bytes, { executionProviders: ['webgpu'], graphOptimizationLevel: 'basic' });
        backend = 'webgpu'; return s;
      } catch (e) { /* fall through to wasm */ }
    }
    const s = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'basic' });
    backend = 'wasm'; return s;
  })();
  sessP.catch(() => { sessP = null; });
  return sessP;
}

/* left/right: Float32Array at 44.1 kHz. Returns { instL, instR, voice } (voice is mono). */
export async function aiSplit(left, right, { onDownload, onStatus, onProgress, signal } = {}) {
  const session = await getSession(onDownload, onStatus);
  const ort = await getOrt();
  const n = left.length;
  const stride = Math.floor(SEG * (1 - CONSTANTS.SEGMENT_OVERLAP));
  const segs = Math.max(1, Math.ceil(Math.max(0, n - SEG) / stride) + 1);
  const instL = new Float32Array(n), instR = new Float32Array(n), voice = new Float32Array(n), w = new Float32Array(n);
  const t0 = performance.now();
  let k = 0;
  onStatus && onStatus('Splitting the voice from the music\u2026');
  for (let start = 0; start < n; start += stride) {
    if (signal && signal.aborted) throw new Error('cancelled');
    const len = Math.min(SEG, n - start);
    const sl = new Float32Array(SEG), sr = new Float32Array(SEG);
    sl.set(left.subarray(start, start + len)); sr.set(right.subarray(start, start + len));
    const input = prepareModelInput(sl, sr);
    const feeds = {};
    feeds[session.inputNames[0]] = new ort.Tensor('float32', input.waveform, [1, 2, SEG]);
    if (session.inputNames.length > 1) feeds[session.inputNames[1]] = new ort.Tensor('float32', input.magSpec, [1, 4, CONSTANTS.MODEL_SPEC_BINS, CONSTANTS.MODEL_SPEC_FRAMES]);
    const out = await session.run(feeds);
    let timeData = null, timeShape = null, freqData = null;
    for (const name of session.outputNames) {
      const t = out[name];
      if (t.dims.length === 4 && t.dims[2] === 2) { timeData = t.data; timeShape = t.dims; }
      else if (t.dims.length === 5 && t.dims[2] === 4) freqData = t.data;
    }
    if (!timeData) throw new Error('Unexpected model output');
    const ch = timeShape[2], S = timeShape[3];
    const specs = freqData ? standaloneMask(freqData) : null;
    // window for overlap-add
    const win = new Float32Array(len);
    for (let i = 0; i < len; i++) win[i] = Math.min(1, i / (stride * 0.5), (len - i) / (stride * 0.5));
    for (let tr = 0; tr < 4; tr++) {
      const f = specs ? standaloneIspec(specs[tr], SEG) : null;
      const base = tr * ch * S;
      for (let i = 0; i < len; i++) {
        const l = timeData[base + i] + (f ? f.left[i] : 0);
        const r = timeData[base + S + i] + (f ? f.right[i] : 0);
        if (tr === 3) voice[start + i] += 0.5 * (l + r) * win[i];
        else { instL[start + i] += l * win[i]; instR[start + i] += r * win[i]; }
      }
    }
    for (let i = 0; i < len; i++) w[start + i] += win[i];
    k++;
    const el = (performance.now() - t0) / 1000;
    onProgress && onProgress(k / segs, el / k * (segs - k));
    await new Promise(r => setTimeout(r, 0));
    if (start + SEG >= n) break;
  }
  for (let i = 0; i < n; i++) { const d = w[i] || 1; instL[i] /= d; instR[i] /= d; voice[i] /= d; }
  return { instL, instR, voice, seconds: (performance.now() - t0) / 1000, backend };
}

/* Quick split: keep the sides and the bass, drop what sits in the middle. */
export function quickSplit(left, right, sampleRate) {
  const n = left.length, instL = new Float32Array(n), instR = new Float32Array(n);
  const a = 1 - Math.exp(-2 * Math.PI * 120 / sampleRate);
  let p1 = 0, p2 = 0, lp = 0, eM = 0, eS = 0;
  for (let i = 0; i < n; i++) {
    const m = 0.5 * (left[i] + right[i]), s = 0.5 * (left[i] - right[i]);
    p1 += a * (m - p1); p2 += a * (p1 - p2); lp += a * (p2 - lp); // keep only the bass from the middle
    instL[i] = s + lp; instR[i] = -s + lp;
    eM += m * m; eS += s * s;
  }
  return { instL, instR, voice: null, sideRatio: eS / (eM + 1e-12) };
}
