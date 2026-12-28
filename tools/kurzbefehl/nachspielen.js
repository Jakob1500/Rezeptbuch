// Spielt die Kurzbefehl-Datei Aktion für Aktion nach (26.12.2026). Netz, Zwischenablage und Fotos sind erfunden, der Ablauf ist der echte aus der Datei.
// lauf({ eingang (Text, Liste oder null = ohne Eingabe gestartet), ablage, netz(url) → {html|text} | null, video: {vorMin, ton} | null, alsText(html) }) → { ablage, meldungen, abbruch, geladen, geloescht }
// Wie auf dem iPhone: Schlägt eine Aktion fehl (kein Netz, kein Ton erkannt), endet der Kurzbefehl dort; in der Zwischenablage bleibt der letzte Stand.
const { execFileSync } = require("child_process"), path = require("path");
const lade = datei => JSON.parse(execFileSync("python3", ["-c", "import plistlib,json,sys;print(json.dumps(plistlib.load(open(sys.argv[1],'rb'))['WFWorkflowActions'],default=str))", datei], { maxBuffer: 5e7 }).toString());
const DATEI = path.join(__dirname, "In-die-Kombuese-unsigniert.shortcut");
// ICU (iPhone) liest „[“, „&&“ und „--“ in einer Zeichenklasse als Mengenangabe und kennt \\u{…} nicht: solche Muster gelten hier als Fehler
const muster = (m, cs) => {
  let f = "gu" + (cs ? "" : "i"); if (/\\u\{/.test(m)) throw new Error("Muster gilt nicht in ICU: " + m); if (/^\(\?m\)/.test(m)) { m = m.slice(4); f += "m"; }
  m = m.replace(/\\[\s\S]|\[((?:\\.|[^\]\\])*)\]/g, (alles, k) => { if (k === undefined) return alles; if (/(?:^|[^\\])\[|&&|--/.test(k)) throw new Error("Klasse gilt nicht in ICU: [" + k + "]"); return "[" + k.replace(/\\?([()])/g, "\\$1") + "]"; });
  return new RegExp(m, f);
};
class Abbruch extends Error {}
async function lauf(o, aktionen) {
  const A = aktionen || lade(DATEI), V = {}, U = {}, aus = { ablage: o.ablage || "", meldungen: [], geladen: [], geloescht: false, gefragt: false, gehoert: false, abbruch: "" };
  const alsText = async x => x == null ? "" : Array.isArray(x) ? (await Promise.all(x.map(alsText))).join("\n") : typeof x === "object" ? (x.umbenannt ? x.html || x.text || "" : x.html ? await o.alsText(x.html) : x.text || "") : String(x);
  const roh = t => { if (!t || typeof t !== "object") return t; const v = t.Value || t; if (v.Type === "Variable") return V[v.VariableName]; if (v.Type === "ActionOutput") return U[v.OutputUUID]; if (v.Type === "ExtensionInput") return eingang; return t; };
  const text = async t => { if (typeof t === "string") return t; if (!t) return ""; const v = t.Value || t; if (v.string === undefined) return alsText(roh(t)); const at = {}; Object.keys(v.attachmentsByRange || {}).forEach(k => at[+k.match(/\d+/)[0]] = v.attachmentsByRange[k]); let r = ""; for (let i = 0; i < v.string.length; i++) r += at[i] ? await alsText(roh(at[i])) : v.string[i]; return r; };
  const voll = x => Array.isArray(x) ? x.some(voll) : !(x == null || x === ""); // nur leere Treffer zählen nicht als Wert
  const sprung = (i, zuSonst) => { const g = A[i].WFWorkflowActionParameters.GroupingIdentifier; for (let j = i + 1; j < A.length; j++) { const q = A[j].WFWorkflowActionParameters; if (q.GroupingIdentifier === g && (q.WFControlFlowMode === 2 || zuSonst && q.WFControlFlowMode === 1)) return j; } };
  const eingang = o.eingang == null ? aus.ablage : o.eingang; // ohne Eingabe gestartet: WFWorkflowNoInputBehavior holt die Zwischenablage; mehrere Objekte (Text und URL) als Liste
  try {
    for (let i = 0; i < A.length; i++) {
      const p = A[i].WFWorkflowActionParameters, k = A[i].WFWorkflowActionIdentifier.replace("is.workflow.actions.", ""); let r;
      if (k === "conditional") {
        if (p.WFControlFlowMode === 1) { i = sprung(i); continue; } if (p.WFControlFlowMode === 2) continue;
        const x = roh(p.WFInput.Variable), ja = p.WFCondition === 100 ? voll(x) : p.WFCondition === 101 ? !voll(x) : p.WFCondition === 0 ? +x < +p.WFNumberValue : (() => { throw new Error("Bedingung " + p.WFCondition); })();
        if (!ja) i = sprung(i, true); continue;
      }
      if (k === "choosefrommenu") { // Antwort: o.antwort (sonst „Löschen“); ein neuer Zweig beendet den vorigen
        if (p.WFControlFlowMode === 2) continue; const g = p.GroupingIdentifier, stelle = f => A.findIndex(x => x.WFWorkflowActionParameters.GroupingIdentifier === g && f(x.WFWorkflowActionParameters));
        if (p.WFControlFlowMode === 1) { i = stelle(x => x.WFControlFlowMode === 2); continue; }
        aus.gefragt = true; aus.ablageBeiFrage = aus.ablage; i = stelle(x => x.WFControlFlowMode === 1 && x.WFMenuItemTitle === (o.antwort || "Löschen")); if (i < 0) throw new Error("Menüpunkt fehlt"); continue;
      }
      if (k === "getclipboard") r = aus.ablage;
      else if (k === "setvariable") V[p.WFVariableName] = roh(p.WFInput);
      else if (k === "gettext") r = await text(p.WFTextActionText);
      else if (k === "text.match") { const t = await text(p.text); r = t.match(muster(p.WFMatchTextPattern, p.WFMatchTextCaseSensitive)) || []; }
      else if (k === "getitemfromlist") { const x = [].concat(roh(p.WFInput)); if (!x.length || x[0] === undefined) throw new Abbruch("Liste ist leer"); r = p.WFItemSpecifier === "Last Item" ? x[x.length - 1] : x[0]; }
      else if (k === "text.replace") r = (await text(p.WFInput)).replace(muster(p.WFReplaceTextFind, p.WFReplaceTextCaseSensitive), await text(p.WFReplaceTextReplace));
      else if (k === "text.split") r = (await text(p.text)).split("\n");
      else if (k === "urlencode") r = encodeURIComponent(await text(p.WFInput));
      else if (k === "url") r = await text(p.WFURLActionURL);
      else if (k === "url.expand") { const u = await text(p.URL); r = o.umleitung && /^https?:\/\/\S+$/.test(u) ? o.umleitung(u) : null; if (!r) throw new Abbruch("Link nicht aufgelöst"); }
      else if (k === "downloadurl") { const u = await text(p.WFURL); aus.geladen.push(u); const a = /^https?:\/\/[^\s/]+\.[^\s/]+(?:\/\S*)?$/.test(u) ? await o.netz(u) : null; if (!a) throw new Abbruch("nicht erreichbar: " + u); r = Object.assign({}, a); }
      else if (k === "setitemname") r = Object.assign({}, roh(p.WFInput), { umbenannt: true });
      else if (k === "setclipboard") aus.ablage = await text(p.WFInput.Value && p.WFInput.Value.string === undefined ? p.WFInput : p.WFInput);
      else if (k === "notification") aus.meldungen.push(await text(p.WFNotificationActionTitle) + " | " + await text(p.WFNotificationActionBody));
      else if (k === "getlastvideo") r = o.video ? [o.video] : [];
      else if (k === "date") r = 0;
      else if (k === "gettimebetweendates") r = o.video.vorMin;
      else if (k === "encodemedia") r = "ton";
      else if (/TranscribeAudio/.test(k)) { if (o.video.ton == null) throw new Abbruch("kein Ton erkannt"); r = o.video.ton; aus.gehoert = true; }
      else if (k === "deletephotos") aus.geloescht = true;
      else if (k === "count") r = (await text(p.Input)).length;
      else throw new Error("Unbekannte Aktion " + k);
      if (p.UUID) U[p.UUID] = r;
    }
  } catch (e) { if (!(e instanceof Abbruch)) throw e; aus.abbruch = e.message; }
  return aus;
}
module.exports = { lauf, lade, DATEI };
