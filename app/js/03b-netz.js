  // ------------------------------------------------------------------ Netz: der einzige Weg zu fremden Servern
  // Neuer Dienst (Server, Angebote …): hier eintragen UND in tools/schutzregel.js (NETZ), sonst sperrt der Browser ihn. Immer ohne Cookies und ohne Absenderadresse.
  var NETZ = {
    produktsuche: "https://de.openfoodfacts.org",
    barcode: "https://world.openfoodfacts.org"
    // server: "https://…"   (Haushalt, siehe kern/haushalt-kern.js)
    // angebote: "https://…" (Sparen, siehe kern/angebote-kern.js)
  };
  var BLOGS = ["https://biancazapatka.com", "https://www.eat-this.org", "https://elavegan.com", "https://drveganblog.com", "https://www.noracooks.com"]; // nur Test-App (Zurücksetzen und füllen)
  // dienst = Name aus NETZ oder Blog-Adresse; liefert geprüftes JSON. o: { warten: ms, fehlt: Wert bei 404, maxMB }
  function netzHolen(dienst, pfad, o) {
    o = o || {}; var basis = NETZ[dienst] || (TESTPROTOKOLL && BLOGS.indexOf(dienst) >= 0 ? dienst : "");
    if (!basis || pfad.charAt(0) !== "/") return Promise.reject(new Error("Server nicht erlaubt"));
    var ab = typeof AbortController === "function" ? new AbortController() : null, uhr = setTimeout(function () { if (ab) ab.abort(); }, o.warten || 12000), ende = function () { clearTimeout(uhr); };
    return fetch(basis + pfad, { signal: ab ? ab.signal : undefined, credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) {
      if (r.status === 404 && "fehlt" in o) return o.fehlt;
      if (!r.ok) throw new Error("Antwort " + r.status);
      return r.text().then(function (t) { return jsonLesen(t, o.maxMB || 5); });
    }).then(function (j) { ende(); return j; }, function (e) { ende(); throw e; });
  }
