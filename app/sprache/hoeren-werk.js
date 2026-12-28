// Spracherkennung auf dem Gerät: Whisper (OpenAI, Apache-2.0) mit onnxruntime-web (Microsoft, MIT). Läuft als eigener Worker, bekommt nur Töne und liefert nur Text.
import "./werk-schutz.js"; // zuerst: sperrt das Netz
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
// Kochbefehle auf zwei Wegen: Whisper schreibt frei mit (gehoert, sicher) und vergleicht mit einer Satzliste (text; wert gegen frei zeigt, wie gut der beste Satz passt). Entschieden wird in StimmeKern.deuten
// Kurze einzelne Wörter versteht es frei nur schlecht, mit Liste gut (gemessen mit künstlichen Stimmen: 17 → über 40 von 48, 28.12.2026)
let zeichen = null; const ascii = t => [...new TextEncoder().encode(t)].map(b => String.fromCharCode(b >= 65 && b <= 90 ? b + 32 : b)).join("");
async function befehl(ton, saetze) {
  if (!zeichen) { zeichen = new Map(); for (let i = 0; i < konf.start[3]; i++) { const w = woerter[i]; if (!w) continue; const t = [...w].map(c => byte[c]); if (t.some(b => b == null)) continue; const k = t.map(b => String.fromCharCode(b >= 65 && b <= 90 ? b + 32 : b)).join(""); if (!zeichen.has(k)) zeichen.set(k, []); zeichen.get(k).push(i); } }
  const h = Object.values(await enc.run({ input_features: new ort.Tensor("float32", mel(ton), [1, MEL, RAHMEN]) }))[0], koepfe = h.dims[2] / 64, leer = () => new ort.Tensor("float32", new Float32Array(0), [1, koepfe, 0, 64]);
  const lauf = async (ein, past, erst) => {
    const r = await dec.run({ input_ids: new ort.Tensor("int64", BigInt64Array.from(ein, BigInt), [1, ein.length]), encoder_hidden_states: h, use_cache_branch: new ort.Tensor("bool", [!erst], [1]), ...past }), [, l, V] = r.logits.dims, z = r.logits.data.subarray((l - 1) * V, l * V), p = { ...past };
    let mx = -Infinity, s = 0; for (let i = 0; i < V; i++) if (z[i] > mx) mx = z[i]; for (let i = 0; i < V; i++) s += Math.exp(z[i] - mx); const n = mx + Math.log(s);
    for (const k in r) if (k.startsWith("present.") && (erst || k.includes(".decoder."))) p[k.replace("present", "past_key_values")] = r[k]; return { z, n, p };
  };
  const past = {}; for (let i = 0; i < art.schichten; i++) for (const a of ["decoder", "encoder"]) for (const b of ["key", "value"]) past[`past_key_values.${i}.${a}.${b}`] = leer();
  const anfang = await lauf(konf.start, past, true), sperre = new Set(konf.sperre), ENDE = [".", "!", "?"];
  const ids = []; let frei = 0, summe = 0, a = anfang; for (let s = 0; s < 32; s++) { let best = -1, bw = -Infinity; for (let i = 0; i < a.z.length; i++) { if (i >= konf.start[3] || sperre.has(i) || s === 0 && konf.anfangSperre.includes(i)) continue; if (a.z[i] > bw) { bw = a.z[i]; best = i; } } summe += bw - a.n; if (s < 14) frei = summe; if (best === konf.ende) break; ids.push(best); a = await lauf([best], a.p); } // verglichen werden nur die ersten 14 Stücke, mitgeschrieben wird auch ein längerer Satz
  const mit = { gehoert: text(ids), sicher: Math.exp(summe / (ids.length + 1)) };
  const glatt = ascii(mit.gehoert.replace(/[.,!?]/g, "").trim()), gleich = saetze.find(t => ascii(t) === glatt); if (gleich) return { text: gleich, wert: frei, frei, abstand: 9, ...mit }; // wörtlich gehört: Vergleichen unnötig
  const alle = [...new Set(saetze)].map(t => ({ t, b: ascii(" " + t) })), fertig = []; let strahl = [{ w: 0, da: "", st: anfang, zu: false }];
  for (let s = 0; s < 14 && strahl.length; s++) {
    const wege = [];
    for (const x of strahl) {
      const passend = alle.filter(c => c.b.startsWith(x.da)), gut = new Set();
      if (x.da) for (const c of passend) if (c.b === x.da) { fertig.push({ t: c.t, w: x.w + x.st.z[konf.ende] - x.st.n }); if (!x.zu) for (const e of ENDE) for (const i of zeichen.get(e) || []) wege.push({ w: x.w + x.st.z[i] - x.st.n, da: x.da, i, st: x.st, zu: true }); }
      if (!x.zu) { for (const c of passend) for (let l = 1; l <= 14 && x.da.length + l <= c.b.length; l++) gut.add(c.b.slice(x.da.length, x.da.length + l)); for (const k of gut) for (const i of zeichen.get(k) || []) wege.push({ w: x.w + x.st.z[i] - x.st.n, da: x.da + k, i, st: x.st }); }
    }
    wege.sort((p, q) => q.w - p.w); const best = fertig.reduce((m, f) => Math.max(m, f.w), -Infinity); strahl = []; // was viel schlechter passt als das Mitgeschriebene, kann kein Befehl sein: aufhören
    for (const w of wege.slice(0, 8)) if (w.w > best && w.w > frei - 15) { const st = await lauf([w.i], w.st.p); strahl.push({ w: w.w, da: w.da, st, zu: w.zu }); }
  }
  fertig.sort((p, q) => q.w - p.w); const e = fertig[0], z = e && fertig.find(f => f.t !== e.t); return e ? { text: e.t, wert: e.w, frei, abstand: z ? e.w - z.w : 9, ...mit } : { text: "", wert: -99, frei, abstand: 0, ...mit };
}
self.onmessage = async e => { const { nr, was, d } = e.data; try { self.postMessage({ nr, ok: was === "laden" ? (await laden(d), true) : was === "befehl" ? await befehl(d.ton, d.saetze) : await erkennen(d.ton) }); } catch (x) { self.postMessage({ nr, fehler: String(x && x.message || x).slice(0, 200) }); } };
