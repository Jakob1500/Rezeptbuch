// Laden-Melder: ganzer Weg mit nachgestelltem iPhone und Push-Dienst.  Aufruf: node tests/laden-melder.test.js
const C = require("crypto"), M = require("../server/laden-melder.js"); let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n, i === undefined ? "" : i); } };
const b64 = b => Buffer.from(b).toString("base64url"), hk = (s, i, f, n) => Buffer.from(C.hkdfSync("sha256", i, s, f, n));
(async () => {
  const ich = C.createECDH("prime256v1"), pub = ich.generateKeys(), auth = C.randomBytes(16), abo = { endpoint: "https://web.push.apple.com/abc", keys: { p256dh: b64(pub), auth: b64(auth) } };
  const lesen = b => { const salz = b.subarray(0, 16), sp = b.subarray(21, 86), ikm = hk(auth, ich.computeSecret(sp), Buffer.concat([Buffer.from("WebPush: info\0"), pub, sp]), 32), c = b.subarray(86), d = C.createDecipheriv("aes-128-gcm", hk(salz, ikm, "Content-Encoding: aes128gcm\0", 16), hk(salz, ikm, "Content-Encoding: nonce\0", 12)); d.setAuthTag(c.subarray(-16)); const t = Buffer.concat([d.update(c.subarray(0, -16)), d.final()]); return JSON.parse(t.subarray(0, t.lastIndexOf(2))); };
  let zeit = Date.now(), post = [], status = 201; const K = Object.assign(M.neueSchluessel(), { kontakt: "https://example.org" });
  const s = M.server({ schluessel: K, herkunft: "https://app.example", pfad: "/test/", jetzt: () => zeit, senden: async (u, x) => { post.push([u, x]); return { status }; } }); await new Promise(r => s.listen(0, "127.0.0.1", r));
  const ruf = async (m, p, d) => { const r = await fetch("http://127.0.0.1:" + s.address().port + p, { method: m, body: d === undefined ? undefined : typeof d === "string" ? d : JSON.stringify(d) }); return [r.status, await r.json()]; };
  const [, { geheim }] = await ruf("POST", "/anmelden", { abo }); check("Geheime Adresse ist lang", geheim && geheim.length >= 32);
  await ruf("GET", "/ankunft/" + geheim); check("Probe meldet sich auch bei leerer Liste", post.length === 1 && lesen(post.pop()[1].body).notification.title === "Es klappt");
  check("Leere Liste: keine Mitteilung", (await ruf("GET", "/ankunft/" + geheim))[1].mitteilung === false && !post.length);
  await ruf("POST", "/stand/" + geheim, { offen: 7 }); check("Mit Liste: Mitteilung", (await ruf("GET", "/ankunft/" + geheim))[1].mitteilung === true && post.length === 1);
  const n = lesen(post[0][1].body).notification; check("Text lesbar nur fürs Gerät", n.title === "Dein Laden ist nah" && n.body === "7 Artikel stehen auf deiner Liste." && n.navigate === "https://app.example/test/", n);
  const [t, k] = post[0][1].headers.Authorization.replace("vapid t=", "").split(", k="), [a, b, c] = t.split("."), P = Buffer.from(k, "base64url"), key = C.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b64(P.subarray(1, 33)), y: b64(P.subarray(33)) } });
  check("Ausweis gültig", C.verify("sha256", Buffer.from(a + "." + b), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(c, "base64url")) && JSON.parse(Buffer.from(b, "base64url")).aud === "https://web.push.apple.com");
  check("3 Stunden Ruhe", (await ruf("GET", "/ankunft/" + geheim))[1].mitteilung === false && post.length === 1); zeit += 4 * 3600000; check("Danach wieder", (await ruf("GET", "/ankunft/" + geheim))[1].mitteilung === true);
  check("Falsches Geheimnis", (await ruf("GET", "/ankunft/falsch/Edeka"))[0] === 404); check("Fremder Push-Server abgelehnt", (await ruf("POST", "/anmelden", { abo: Object.assign({}, abo, { endpoint: "https://127.0.0.1/x" }) }))[0] === 400);
  check("Kaputte Anfrage", (await ruf("POST", "/anmelden", "{kaputt"))[0] === 400 && (await ruf("POST", "/stand/" + geheim, { offen: "viele" }))[0] === 400); check("Zu große Anfrage", await ruf("POST", "/anmelden", "x".repeat(9000)).then(r => r[0] === 413, () => true));
  zeit += 4 * 3600000; let v = post.length; await Promise.all([1, 2, 3].map(() => ruf("GET", "/ankunft/" + geheim))); check("Drei Läden nebeneinander: eine Mitteilung", post.length === v + 1);
  zeit += 4 * 3600000; status = 500; check("Push-Störung wird gemeldet", (await ruf("GET", "/ankunft/" + geheim))[0] === 502); status = 201; check("Danach sofort neuer Versuch möglich", (await ruf("GET", "/ankunft/" + geheim))[1].mitteilung === true);
  zeit += 4 * 3600000; status = 410; check("Abgemeldetes Gerät wird gelöscht", (await ruf("GET", "/ankunft/" + geheim))[0] === 410 && (await ruf("GET", "/ankunft/" + geheim))[0] === 404);
  let r; for (let i = 0; i < 40; i++) r = await ruf("GET", "/x"); check("Bremse bei zu vielen Anfragen", r[0] === 429); s.close(); console.log("Laden-Melder: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
})();
