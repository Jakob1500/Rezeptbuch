/** Tresor-Kern (1.1.2027): verschlüsselt die Sicherung mit einem Code, den nur der Nutzer hat. Nur WebCrypto, keine Bibliothek, kein Netz.
 *  Code (100 Bit Zufall) → PBKDF2 → Hauptschlüssel → je Zweck ein eigener Schlüssel: „sicherung“ jetzt, „abgleich“ für den späteren Server.
 *  So genügt später derselbe Code, und der Server bekommt nur Unlesbares, nie Code oder Schlüssel.
 *  Datei = JSON { app, kopf, daten }. Der Kopf ist lesbar, aber mitgeprüft: nur Salz, Runden und IV, kein Name, kein Datum. */
(function (root) {
  "use strict";
  var C = root.crypto || (typeof globalThis !== "undefined" ? globalThis.crypto : null), APP = "rezeptbuch-tresor", RUNDEN = 600000, MAX = 5000000;
  var ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // ohne I, L, O, U
  function bytes(t) { return new TextEncoder().encode(t); }
  function fehler(art) { var e = new Error(art); e.art = art; return e; } // format | code
  function b64(b) { var t = []; for (var i = 0; i < b.length; i += 32766) t.push(btoa(String.fromCharCode.apply(null, b.subarray(i, i + 32766)))); return t.join(""); } // 32766 ist durch 3 teilbar
  function unb64(s, n) { var t; try { t = atob(s); } catch (e) { throw fehler("format"); } if (n && t.length !== n) throw fehler("format"); var b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
  /** 20 Zeichen zu 5 Bit, in Vierergruppen */
  function codeNeu() { return Array.from(C.getRandomValues(new Uint8Array(20)), function (b, i) { return (i && i % 4 === 0 ? "-" : "") + ALPHABET[b & 31]; }).join(""); }
  /** Klein getippt, ohne Striche, O statt 0: gleicher Code. Etwas anderes als ein Code → "" */
  function codeRein(x) { var c = String(x).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"); return /^[0-9A-HJKMNP-TV-Z]{20}$/.test(c) ? c : ""; }
  function gleich(a, b) { return !!codeRein(a) && codeRein(a) === codeRein(b); }
  /** Hauptschlüssel: lässt sich nicht auslesen, nur benutzen. Passt so in die Datenbank; der Code selbst wird nie gespeichert */
  async function anlegen(code, salz, runden) {
    var c = codeRein(code); if (!c) throw fehler("code"); salz = salz || b64(C.getRandomValues(new Uint8Array(16))); runden = runden || RUNDEN;
    var roh = await C.subtle.importKey("raw", bytes(c), "PBKDF2", false, ["deriveKey"]);
    return { haupt: await C.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salz, 16), iterations: runden }, roh, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign"]), salz: salz, runden: runden };
  }
  async function fuer(zweck, s) { return C.subtle.importKey("raw", await C.subtle.sign("HMAC", s.haupt, bytes("kombuese/" + zweck + "/1")), "AES-GCM", false, ["encrypt", "decrypt"]); }
  async function zu(text, s) {
    var iv = C.getRandomValues(new Uint8Array(12)), kopf = JSON.stringify({ v: 1, runden: s.runden, salz: s.salz, iv: b64(iv) }); // jedes Mal neuer IV
    var geheim = await C.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: bytes(kopf) }, await fuer("sicherung", s), bytes(text));
    return '{"app":"' + APP + '","kopf":' + JSON.stringify(kopf) + ',"daten":"' + b64(new Uint8Array(geheim)) + '"}';
  }
  /** Text einer Datei → { kopf, daten, k } oder null, wenn es keine verschlüsselte Sicherung ist */
  function lesen(text) {
    if (typeof text !== "string" || text.slice(0, 60).indexOf('"' + APP + '"') === -1) return null;
    try { var j = JSON.parse(text), k = JSON.parse(j.kopf); // Runden begrenzen: eine präparierte Datei soll das Gerät nicht lange rechnen lassen
      if (j.app !== APP || typeof j.daten !== "string" || k.v !== 1 || !Number.isInteger(k.runden) || k.runden < RUNDEN || k.runden > MAX || unb64(k.salz, 16).length !== 16 || unb64(k.iv, 12).length !== 12) return null;
      return { kopf: j.kopf, daten: j.daten, k: k };
    } catch (e) { return null; }
  }
  /** Wirft „code“, wenn der Code nicht passt oder die Datei verändert wurde; beides ist grundsätzlich nicht zu unterscheiden */
  async function auf(d, s) {
    var b = unb64(d.daten); try { return new TextDecoder().decode(await C.subtle.decrypt({ name: "AES-GCM", iv: unb64(d.k.iv, 12), additionalData: bytes(d.kopf) }, await fuer("sicherung", s), b)); } catch (e) { throw fehler("code"); }
  }
  var api = { codeNeu: codeNeu, codeRein: codeRein, gleich: gleich, anlegen: anlegen, zu: zu, lesen: lesen, auf: auf };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TresorKern = api;
})(typeof self !== "undefined" ? self : this);
