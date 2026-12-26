// Spracherkennung auf dem Gerät: Whisper (OpenAI, Apache-2.0) mit onnxruntime-web (Microsoft, MIT). Läuft als eigener Worker, bekommt nur Töne und liefert nur Text.
import * as ort from "./ort.wasm.min.mjs";
const N = 400, H = 160, MEL = 80, RAHMEN = 3000; let enc, dec, woerter, konf, art;
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("./", import.meta.url).href; ort.env.logLevel = "error";
const fenster = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
const cosT = Float64Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float64Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * i / N));
// Fourier für 400 Werte: 25 Teilfolgen der Länge 16 einzeln, dann zusammengesetzt
function leistung(x, aus) {
  const R = new Float64Array(25 * 16), I = new Float64Array(25 * 16);
  for (let a = 0; a < 25; a++) for (let k = 0; k < 16; k++) { let r = 0, m = 0; for (let b = 0; b < 16; b++) { const v = x[a + 25 * b], t = (25 * b * k) % N; r += v * cosT[t]; m -= v * sinT[t]; } R[a * 16 + k] = r; I[a * 16 + k] = m; }
  for (let k = 0; k <= N / 2; k++) { let r = 0, m = 0; for (let a = 0; a < 25; a++) { const p = a * 16 + k % 16, t = (a * k) % N, c = cosT[t], s = sinT[t]; r += R[p] * c + I[p] * s; m += I[p] * c - R[p] * s; } aus[k] = r * r + m * m; }
}
const FILTER = (() => { // Mel-Filter nach Slaney, wie Whisper sie nutzt
  const hz2 = m => m < 15 ? 200 * m / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27), m1 = 15 + 27 * Math.log(8) / Math.log(6.4), p = Array.from({ length: MEL + 2 }, (_, i) => hz2(m1 * i / (MEL + 1))), f = [];
  for (let i = 0; i < MEL; i++) { const l = []; for (let k = 0; k <= N / 2; k++) { const h = k * 40, w = Math.max(0, Math.min((h - p[i]) / (p[i + 1] - p[i]), (p[i + 2] - h) / (p[i + 2] - p[i + 1]))); if (w > 0) l.push([k, w * 2 / (p[i + 2] - p[i])]); } f.push(l); } return f;
})();
export function mel(ton) {
  const lang = RAHMEN * H, x = new Float32Array(lang + N), n = Math.min(ton.length, lang); x.set(ton.subarray(0, n), N / 2); for (let i = 0; i < N / 2; i++) { x[N / 2 - 1 - i] = ton[i + 1] || 0; }
  const m = new Float32Array(MEL * RAHMEN), w = new Float64Array(N), p = new Float64Array(N / 2 + 1); let max = -Infinity;
  const ende = Math.min(RAHMEN, Math.ceil((n + N) / H) + 1); m.fill(-10);
  for (let t = 0; t < ende; t++) { for (let i = 0; i < N; i++) w[i] = x[t * H + i] * fenster[i]; leistung(w, p); for (let i = 0; i < MEL; i++) { let s = 0; for (const [k, g] of FILTER[i]) s += p[k] * g; m[i * RAHMEN + t] = Math.log10(Math.max(1e-10, s)); } }
  for (const v of m) if (v > max) max = v; for (let i = 0; i < m.length; i++) m[i] = (Math.max(m[i], max - 8) + 4) / 4; return m;
}
const byte = (() => { const o = {}, l = []; for (let b = 0; b < 256; b++) if (b > 32 && b < 127 || b > 160 && b < 173 || b > 173) l.push(b); let n = 0; for (let b = 0; b < 256; b++) o[String.fromCharCode(l.includes(b) ? b : 256 + n++)] = b; return o; })();
const text = ids => new TextDecoder().decode(Uint8Array.from(ids.flatMap(i => [...(woerter[i] || "")].map(c => byte[c]).filter(b => b != null)))).trim();
async function laden(d) { // d: { wasm, hoeren, schreiben, woerter } als Bytes; die App hat die Prüfsummen schon verglichen
  ort.env.wasm.wasmBinary = d.wasm; const o = { executionProviders: ["wasm"], graphOptimizationLevel: "all" }; enc = await ort.InferenceSession.create(d.hoeren, o); dec = await ort.InferenceSession.create(d.schreiben, o);
  const j = JSON.parse(new TextDecoder().decode(d.woerter)); woerter = j.w; konf = j.k; art = { schichten: dec.inputNames.filter(n => /decoder\.key$/.test(n)).length };
}
async function erkennen(ton) {
  const t0 = performance.now(), f = new ort.Tensor("float32", mel(ton), [1, MEL, RAHMEN]), t1 = performance.now(), h = Object.values(await enc.run({ input_features: f }))[0], t2 = performance.now();
  const [, , breite] = h.dims, koepfe = breite / 64, leer = () => new ort.Tensor("float32", new Float32Array(0), [1, koepfe, 0, 64]), sperre = new Set(konf.sperre);
  let ein = konf.start, past = {}, ids = [], summe = 0; for (let i = 0; i < art.schichten; i++) for (const a of ["decoder", "encoder"]) for (const b of ["key", "value"]) past[`past_key_values.${i}.${a}.${b}`] = leer();
  for (let s = 0; s < 120; s++) {
    const r = await dec.run({ input_ids: new ort.Tensor("int64", BigInt64Array.from(ein, BigInt), [1, ein.length]), encoder_hidden_states: h, use_cache_branch: new ort.Tensor("bool", [s > 0], [1]), ...past });
    const [, l, V] = r.logits.dims, z = r.logits.data.subarray((l - 1) * V, l * V); let best = -1, bw = -Infinity, mx = 0;
    for (let i = 0; i < V; i++) { if (i >= konf.start[3] || sperre.has(i) || s === 0 && konf.anfangSperre.includes(i)) continue; if (z[i] > bw) { bw = z[i]; best = i; } }
    for (let i = 0; i < V; i++) mx += Math.exp(z[i] - bw); summe -= Math.log(mx);
    if (best === konf.ende) break; ids.push(best); ein = [best];
    for (const k in r) if (k.startsWith("present.")) { const n = k.replace("present", "past_key_values"); if (s === 0 || k.includes(".decoder.")) past[n] = r[k]; }
    const L = ids.length; if (L > 12 && [1, 2, 3, 4].some(g => { for (let q = 0; q < g * 3; q++) if (ids[L - 1 - q] !== ids[L - 1 - q - g]) return false; return true; })) break; // hängt in einer Schleife
  }
  return { text: text(ids), sicher: Math.exp(summe / (ids.length + 1)), ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round) };
}
self.onmessage = async e => { const { nr, was, d } = e.data; try { self.postMessage({ nr, ok: was === "laden" ? (await laden(d), true) : await erkennen(d.ton) }); } catch (x) { self.postMessage({ nr, fehler: String(x && x.message || x).slice(0, 200) }); } };
