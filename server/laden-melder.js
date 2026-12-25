/**
 * Laden-Melder (25.12.2026) – VORBEREITUNG für den späteren Server, noch nirgends eingebaut oder gestartet.
 * Das iPhone ruft beim Ankommen am Laden eine geheime Adresse auf (Kurzbefehle → Automation → Ankunft → „Kombüse Laden“, siehe tools/kurzbefehl/laden-bauen.py).
 * Steht etwas auf der Einkaufsliste, schickt der Server eine Web-Push-Mitteilung an die Kombüse.
 * Der Server kennt nur: Push-Adresse des Geräts, Anzahl offener Artikel, Zeitpunkt der letzten Mitteilung. Keinen Standort, keine Artikel, keine Ladennamen.
 * Ob ein Laden nah ist, entscheidet allein das iPhone. Der erste Aufruf nach dem Anmelden ist die Probe beim Einrichten: Sie meldet sich immer und zählt nicht als Einkauf.
 * Nur Node, keine fremden Pakete. Schlüssel kommen aus der Umgebung: VAPID_OEFFENTLICH, VAPID_GEHEIM, KONTAKT (mailto: oder https:), HERKUNFT (Adresse der App).
 */
"use strict";
const C = require("crypto"), http = require("http"), fs = require("fs");
const PAUSE = 3 * 3600000, MAX = 4096, GERAETE_MAX = 500, PUSH_HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/];
const b64 = b => Buffer.from(b).toString("base64url"), ab = s => Buffer.from(String(s), "base64url"), hash = s => C.createHash("sha256").update(String(s)).digest("hex");
const hkdf = (salz, ikm, info, n) => Buffer.from(C.hkdfSync("sha256", ikm, salz, info, n));

/** Nachricht für genau dieses Gerät verschlüsseln (RFC 8291, aes128gcm). Apple/Google sehen den Text nicht. */
function verschluesseln(text, p256dh, auth) {
  const geraet = ab(p256dh), e = C.createECDH("prime256v1"), ich = e.generateKeys(), salz = C.randomBytes(16);
  const ikm = hkdf(ab(auth), e.computeSecret(geraet), Buffer.concat([Buffer.from("WebPush: info\0"), geraet, ich]), 32);
  const g = C.createCipheriv("aes-128-gcm", hkdf(salz, ikm, "Content-Encoding: aes128gcm\0", 16), hkdf(salz, ikm, "Content-Encoding: nonce\0", 12));
  const kopf = Buffer.alloc(21); salz.copy(kopf); kopf.writeUInt32BE(4096, 16); kopf[20] = ich.length;
  return Buffer.concat([kopf, ich, g.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), g.final(), g.getAuthTag()]);
}
/** Ausweis des Servers (RFC 8292) */
function ausweis(endpunkt, K, jetzt) {
  const pub = ab(K.oeffentlich), key = C.createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)), d: K.geheim } });
  const t = b64('{"typ":"JWT","alg":"ES256"}') + "." + b64(JSON.stringify({ aud: new URL(endpunkt).origin, exp: Math.floor(jetzt / 1000) + 12 * 3600, sub: K.kontakt }));
  return "vapid t=" + t + "." + b64(C.sign("sha256", Buffer.from(t), { key, dsaEncoding: "ieee-p1363" })) + ", k=" + K.oeffentlich;
}
function neueSchluessel() { const e = C.createECDH("prime256v1"); e.generateKeys(); const d = Buffer.alloc(32), p = e.getPrivateKey(); p.copy(d, 32 - p.length); return { oeffentlich: b64(e.getPublicKey()), geheim: b64(d) }; }

/** o: { schluessel, herkunft, datei?, senden?(url, optionen), jetzt?() } */
function server(o) {
  const jetzt = o.jetzt || Date.now, senden = o.senden || ((u, x) => fetch(u, Object.assign({ redirect: "error", signal: AbortSignal.timeout(10000) }, x)));
  let G = {}; if (o.datei && fs.existsSync(o.datei)) G = JSON.parse(fs.readFileSync(o.datei, "utf8"));
  const merken = () => { if (!o.datei) return; fs.writeFileSync(o.datei + ".neu", JSON.stringify(G), { mode: 0o600 }); fs.renameSync(o.datei + ".neu", o.datei); };
  let takt = {}, ab0 = 0; const zuViel = ip => { if (jetzt() - ab0 > 60000) { takt = {}; ab0 = jetzt(); } return (takt[ip] = (takt[ip] || 0) + 1) > 30; };
  const aboGut = a => { try { const u = new URL(a.endpoint); return u.protocol === "https:" && PUSH_HOSTS.some(r => r.test(u.host)) && ab(a.keys.p256dh).length === 65 && ab(a.keys.auth).length === 16 && a.endpoint.length < 1000; } catch (e) { return false; } };
  async function antwort(q, koerper) {
    const w = new URL(q.url, "http://x").pathname.split("/").filter(Boolean).map(decodeURIComponent), d = koerper ? JSON.parse(koerper) : {};
    if (q.method === "POST" && w[0] === "anmelden") { // Gerät anlegen → geheime Adresse, die nur dieses iPhone kennt
      if (!aboGut(d.abo)) return [400, { fehler: "abo" }]; if (Object.keys(G).length >= GERAETE_MAX) return [503, { fehler: "voll" }];
      const geheim = b64(C.randomBytes(24)); G[hash(geheim)] = { abo: { endpoint: d.abo.endpoint, keys: { p256dh: d.abo.keys.p256dh, auth: d.abo.keys.auth } }, offen: 0, zuletzt: 0, probe: true }; merken(); return [200, { geheim }];
    }
    const g = G[hash(w[1] || "")]; if (!g) return [404, { fehler: "unbekannt" }];
    if (q.method === "POST" && w[0] === "stand") { if (!Number.isInteger(d.offen) || d.offen < 0 || d.offen > 999) return [400, { fehler: "offen" }]; if (d.offen !== g.offen) { g.offen = d.offen; merken(); } return [200, { ok: true }]; }
    if (q.method === "POST" && w[0] === "abmelden") { delete G[hash(w[1])]; merken(); return [200, { ok: true }]; }
    if (w[0] === "ankunft") {
      const probe = !!g.probe, vorher = g.zuletzt;
      if (!probe && !g.offen) return [200, { mitteilung: false, grund: "Liste leer" }]; if (!probe && jetzt() - g.zuletzt < PAUSE) return [200, { mitteilung: false, grund: "gerade erst gemeldet" }];
      g.probe = false; if (!probe) g.zuletzt = jetzt(); // sofort setzen: Zwei Läden nebeneinander lösen gleichzeitig aus
      const text = JSON.stringify({ web_push: 8030, notification: { title: probe ? "Es klappt" : "Dein Laden ist nah", body: probe ? "Ab jetzt meldet sich die Kombüse in der Nähe deiner Läden." : g.offen === 1 ? "1 Artikel steht auf deiner Liste." : g.offen + " Artikel stehen auf deiner Liste.", navigate: o.herkunft + (o.pfad || "/") } });
      let r; try { r = await senden(g.abo.endpoint, { method: "POST", headers: { TTL: "900", Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: ausweis(g.abo.endpoint, o.schluessel, jetzt()) }, body: verschluesseln(text, g.abo.keys.p256dh, g.abo.keys.auth) }); } catch (e) { r = { status: 599 }; }
      if (r.status === 404 || r.status === 410) { delete G[hash(w[1])]; merken(); return [410, { fehler: "abgemeldet" }]; } if (r.status >= 300) { g.probe = probe; g.zuletzt = vorher; merken(); return [502, { fehler: "push " + r.status }]; }
      merken(); return [200, { mitteilung: true }];
    }
    return [404, { fehler: "unbekannt" }];
  }
  return http.createServer((q, s) => {
    const fertig = (c, j) => { s.writeHead(c, { "Content-Type": "application/json", "Access-Control-Allow-Origin": o.herkunft, "Access-Control-Allow-Headers": "content-type", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }); s.end(JSON.stringify(j)); };
    if (zuViel(q.socket.remoteAddress)) return fertig(429, { fehler: "zu oft" }); if (q.method === "OPTIONS") return fertig(200, {});
    let t = "", zu = false; q.on("data", x => { t += x; if (t.length > MAX && !zu) { zu = true; fertig(413, { fehler: "zu groß" }); q.destroy(); } });
    q.on("end", () => { if (!zu) antwort(q, t).then(r => fertig(r[0], r[1]), () => fertig(400, { fehler: "Anfrage" })); });
  });
}
module.exports = { server, verschluesseln, ausweis, neueSchluessel };
if (require.main === module) {
  const E = process.env; if (process.argv[2] === "schluessel") { console.log(neueSchluessel()); process.exit(); }
  for (const k of ["VAPID_OEFFENTLICH", "VAPID_GEHEIM", "KONTAKT", "HERKUNFT"]) if (!E[k]) { console.error("Fehlt: " + k); process.exit(1); }
  server({ schluessel: { oeffentlich: E.VAPID_OEFFENTLICH, geheim: E.VAPID_GEHEIM, kontakt: E.KONTAKT }, herkunft: E.HERKUNFT, pfad: E.PFAD, datei: E.DATEI || "geraete.json" }).listen(+E.PORT || 8090, "127.0.0.1");
}
