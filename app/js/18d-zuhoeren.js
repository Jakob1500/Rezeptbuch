  // ------------------------------------------------------------------ Zuhören im Kochmodus, nur auf dem Gerät (Jakob, 28.12.2026: nichts an Apple). Ersetzt die Spracherkennung des Browsers
  // Mikrofon → Sprechpausen finden → Whisper schreibt mit und vergleicht mit der Befehlsliste (StimmeKern.saetze); StimmeKern.deuten entscheidet, was gemeint war. Ton liegt nur im Arbeitsspeicher und wird danach verworfen.
  function hoerKlang() { // muss beim Antippen entstehen, sonst lässt das iPhone keinen Ton durch; bleibt bis zum Ende des Zuhörens
    var C = window.AudioContext || window.webkitAudioContext; if (!STIMME.klang) STIMME.klang = new C(); if (STIMME.klang.state === "suspended") STIMME.klang.resume().catch(function () { /* egal */ }); return STIMME.klang;
  }
  function hoerKlangWeg() { var c = STIMME.klang; STIMME.klang = null; if (c) try { c.close().catch(function () { /* egal */ }); } catch (e) { /* egal */ } }
  function Zuhoerer(saetze) { // Meldungen: onbereit(), onbefehl(Gehörtes), ondenkt(ja), onfehler(name)
    var ich = this, aus = false, strom = null, knoten = [], puffer = [], vor = [], ruhe = 0.004, sprich = 0, still = 0, denkt = false, wartet = null;
    ich.abort = function () { aus = true; knoten.forEach(function (k) { try { k.disconnect(); } catch (e) { /* egal */ } }); knoten = []; puffer = []; vor = []; wartet = null; if (strom) strom.getTracks().forEach(function (t) { t.stop(); }); strom = null; };
    var hoer = function (ton, rate) { // wer weiterspricht, während die App noch überlegt, kommt danach dran
      if (denkt) { wartet = ton; return; } denkt = true; ich.ondenkt(true); var fertig = function () { denkt = false; if (aus) return false; ich.ondenkt(false); return true; };
      hoerTon(ton, rate).then(function (t) { return sprWerk().then(function () { return sprRuf("befehl", { ton: t, saetze: saetze }); }); }).then(function (r) { if (!fertig()) return; ich.onbefehl(r); var w = wartet; wartet = null; if (w && !aus) hoer(w, rate); }, function () { if (fertig()) ich.onfehler("werk"); });
    };
    ich.start = function () {
      var klang = hoerKlang(); sprWerk().catch(function () { if (!aus) ich.onfehler("werk"); });
      navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, echoCancellation: true } }).then(function (s) {
        if (aus) { s.getTracks().forEach(function (t) { t.stop(); }); return; } strom = s; if (klang.state === "suspended") klang.resume().catch(function () { /* egal */ });
        s.getTracks()[0].onended = function () { if (!aus) ich.onfehler("weg"); };
        var q = klang.createMediaStreamSource(s), p = klang.createScriptProcessor(2048, 1, 1), l = klang.createGain(), block = 2048 / klang.sampleRate; l.gain.value = 0; q.connect(p); p.connect(l); l.connect(klang.destination); knoten = [q, p, l]; ich.onbereit();
        p.onaudioprocess = function (ev) {
          if (aus) return; var x = new Float32Array(ev.inputBuffer.getChannelData(0)), e = 0; for (var i = 0; i < x.length; i++) e += x[i] * x[i]; e = Math.sqrt(e / x.length);
          var laut = e > Math.max(0.008, ruhe * 3); if (!laut) ruhe += (e - ruhe) * 0.05; else if (!puffer.length || sprich > 5) ruhe += (e - ruhe) * 0.004; // Dunstabzug und Kochen heben die Schwelle langsam an
          if (!puffer.length) { vor.push(x); if (vor.length * block > 0.35) vor.shift(); if (!laut) { sprich = 0; return; } sprich += block; if (sprich < 0.06) return; puffer = vor; vor = []; still = 0; return; }
          puffer.push(x); if (laut) { sprich += block; still = 0; } else still += block; var lang = puffer.length * block;
          if (still < 0.55 && lang < 6) return; var ton = puffer, kurz = sprich < 0.15; puffer = []; sprich = 0; if (kurz || lang >= 6) return; // Klopfen oder Dauergeräusch
          hoer(ton, klang.sampleRate);
        };
      }).catch(function (e) { if (!aus) ich.onfehler(/NotAllowed|Security/.test(e && e.name) ? "verboten" : "mikro"); });
    };
  }
  function hoerTon(l, rate) { // Blöcke → 16 000 Werte je Sekunde, vorn und hinten etwas Stille, gleiche Lautstärke
    var n = l.reduce(function (s, x) { return s + x.length; }, 0), o = new OfflineAudioContext(1, Math.ceil((n / rate + 0.4) * SPR.probe), SPR.probe), b = o.createBuffer(1, n, rate), d = b.getChannelData(0), i = 0, q = o.createBufferSource(); l.forEach(function (x) { d.set(x, i); i += x.length; });
    q.buffer = b; q.connect(o.destination); q.start(0.2); return o.startRendering().then(function (a) { var t = a.getChannelData(0), m = 0; for (i = 0; i < t.length; i++) m = Math.max(m, Math.abs(t[i])); if (m > 0) for (i = 0; i < t.length; i++) t[i] *= 0.5 / m; return t; });
  }
