  // ------------------------------------------------------------------ Willkommensseite: Der Sanddorn wächst wie im Zeitraffer (Jakob, 26.12.2026)
  // Zwei Fassungen: gemalt (Video aus Blender) und gezeichnet (hier gerechnet, als Ersatz ohne Netz).
  // Der Zweig streckt sich und wird unten dicker, neue Knospen entstehen an der Spitze und wandern beim Strecken auseinander, Blätter entfalten sich, Beeren reifen von Grün zu Orange. Danach weht er im Wind, mit Böen.
  // Ausgewachsen ist es genau der Zweig aus DORN (11-gelerntes.js). Gerechnet wird Bild für Bild aus der Zeit, nur solange die Seite offen ist.
  var DORN_DAUER = 3800, DORN_FERTIG = 5600, DORN_START = 0.24, DORN_PLAN = null;
  function dornKurve(stuecke) { // Bézierstücke → 121 Punkte in gleichem Abstand
    var roh = [], weg = [0], aus = [], k = 0; stuecke.forEach(function (b) { for (var n = 0; n <= 80; n++) { var t = n / 80, u = 1 - t; roh.push([u * u * u * b[0] + 3 * u * u * t * b[2] + 3 * u * t * t * b[4] + t * t * t * b[6], u * u * u * b[1] + 3 * u * u * t * b[3] + 3 * u * t * t * b[5] + t * t * t * b[7]]); } });
    for (var i = 1; i < roh.length; i++) weg.push(weg[i - 1] + Math.hypot(roh[i][0] - roh[i - 1][0], roh[i][1] - roh[i - 1][1]));
    var ganz = weg[weg.length - 1]; for (var m = 0; m <= 120; m++) { var z = ganz * m / 120; while (k < weg.length - 2 && weg[k + 1] < z) k++; var q = (z - weg[k]) / (weg[k + 1] - weg[k] || 1); aus.push([roh[k][0] + (roh[k + 1][0] - roh[k][0]) * q, roh[k][1] + (roh[k + 1][1] - roh[k][1]) * q]); }
    aus.lang = ganz; return aus;
  }
  function dornAuf(K, s) { var x = Math.max(0, Math.min(1, s)) * 120, i = Math.min(119, Math.floor(x)), q = x - i; return [K[i][0] + (K[i + 1][0] - K[i][0]) * q, K[i][1] + (K[i + 1][1] - K[i][1]) * q]; }
  function dornWeich(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function dornSpitze(ms) { var x = Math.max(0, Math.min(1, ms / DORN_DAUER)); return DORN_START + (1 - DORN_START) * (1 - Math.pow(1 - x, 2.1)); } // zügig los, zum Ende immer ruhiger
  function dornKnospe(f) { return f < 0.3 ? f : 0.3 + (f - 0.3) * 0.62; } // so lang ist der Zweig, wenn an seiner Spitze die Knospe für Stelle f entsteht
  function dornStelle(f, T) { var a = dornKnospe(f); return T <= a ? T : a + (T - a) * (f - a) / (1 - a); }
  function dornPlan() {
    if (DORN_PLAN) return DORN_PLAN;
    var H = dornKurve([[-60, 150, -20, 125, 10, 110, 40, 108], [40, 108, 96, 104, 160, 92, 262, 50]]), N = dornKurve([[118, 100, 140, 112, 160, 116, 184, 114]]), wann = function (T) { var ms = 0; while (ms < DORN_DAUER && dornSpitze(ms) < T) ms += 20; return ms; };
    var naechst = function (K, x, y) { var b = [1e9, 0]; K.forEach(function (q, i) { var d = Math.hypot(q[0] - x, q[1] - y); if (d < b[0]) b = [d, i / 120]; }); return b; }, ab = naechst(H, 118, 100)[1], abMs = wann(dornKnospe(ab)) + 250;
    return DORN_PLAN = { H: H, N: N, ab: ab, abMs: abMs, teile: DORN.map(function (t, i) {
      var h = naechst(H, t[1], t[2]), n = naechst(N, t[1], t[2]), neben = n[0] + 1 < h[0], f = neben ? n[1] : h[1], A = dornAuf(neben ? N : H, f);
      return { art: t[0], neben: neben, f: f, dx: t[1] - A[0], dy: t[2] - A[1], w: t[3], r: t[0] === "b" ? t[3] : t[4], ms: neben ? abMs + 250 + 800 * f : wann(dornKnospe(f)), i: i };
    }) };
  }
  function dornSvg() {
    return '<svg class="sanddorn waechst" viewBox="0 0 168 264" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="translate(23 254) rotate(-48) translate(-40 -108)"><path class="holz"/><path class="holz"/>' +
      dornPlan().teile.map(function (t) { return t.art === "b" ? '' : '<g class="teil" data-i="' + t.i + '"><path class="b' + t.art + '" d="' + dornBlatt(t.r) + '"/><path class="ader" d="M' + t.r * 0.06 + ' 0H' + t.r * 0.8 + '"/></g>'; }).join("") +
      dornPlan().teile.map(function (t) { return t.art !== "b" ? '' : '<g class="teil" data-i="' + t.i + '"><circle r="' + t.r + '"/><circle class="punkt" cx="' + t.r * 0.5 + '" cy="' + -t.r * 0.42 + '" r="' + t.r * 0.11 + '"/></g>'; }).join("") + '</g></svg>';
  }
  // Wind: ruhiges Wiegen, dazu alle paar Sekunden eine Böe, die den Zweig zur Seite drückt und ausschwingen lässt. Die Spitze folgt etwas später als der Fuß
  function dornBoe(s) { var b = Math.max(0, Math.sin(s * 0.9 - 0.6)) * (0.65 + 0.35 * Math.sin(s * 0.37 + 1)); return b * b; }
  function dornWind(s) { var b = dornBoe(s); return 0.03 * Math.sin(s * 1.3) + 0.14 * b + 0.035 * b * Math.sin(s * 6.2) + 0.014 * Math.sin(s * 3.1 + 1); }
  // Ein Bild zum Zeitpunkt ms; still = ohne Wind
  function dornMalen(svg, ms, still) {
    var P = dornPlan(), T = dornSpitze(ms), jung = 1 - dornWeich(ms / DORN_FERTIG), s = ms / 1000, stark = still ? 0 : 0.35 + 0.65 * (1 - jung);
    // Biegen: je weiter oben, desto mehr; junge Triebe hängen etwas über
    var biege = function (p, f) { var w = still ? 0 : (dornWind(s - f * 0.28) * stark + 0.05 * jung * Math.sin(s * 2.1) + 0.16 * jung) * f * f * 1.4, c = Math.cos(w), n = Math.sin(w), x = p[0] - 40, y = p[1] - 108; return [40 + x * c - y * n, 108 + x * n + y * c, w]; };
    var haupt = function (f) { return biege(dornAuf(P.H, f), f); }, ur = dornAuf(P.N, 0), T2 = dornWeich((ms - P.abMs) / 1700), fuss = dornStelle(P.ab, T);
    var neben = function (f) { var a = haupt(fuss), q = dornAuf(P.N, f), w = a[2] * 1.3 - 0.35 * (1 - T2) + (still ? 0 : 0.5 * f * dornWind(s - 0.35) * stark), c = Math.cos(w), n = Math.sin(w), x = q[0] - ur[0], y = q[1] - ur[1]; return [a[0] + x * c - y * n, a[1] + x * n + y * c, w]; };
    var holz = function (stelle, bis, dick) { // nach oben dünner werdender Trieb als Fläche
      if (bis < 0.01) return ""; var l = [], r = [], n = 22, i, p, q, dx, dy, d, b; for (i = 0; i <= n; i++) { p = stelle(bis * i / n); q = stelle(Math.min(1, bis * i / n + 0.004)); if (i === n) { q = p; p = stelle(bis - 0.004); } dx = q[0] - p[0]; dy = q[1] - p[1]; d = Math.hypot(dx, dy) || 1; if (i === n) p = q; b = dick(bis * i / n); l.push([p[0] - dy / d * b, p[1] + dx / d * b]); r.unshift([p[0] + dy / d * b, p[1] - dx / d * b]); }
      var z = function (v) { return v[0].toFixed(2) + " " + v[1].toFixed(2); }, e = dick(bis).toFixed(2); return "M" + l.map(z).join("L") + "A" + e + " " + e + " 0 0 0 " + r.map(z).join("L") + "Z"; };
    var w = svg.querySelectorAll(".holz"); w[0].setAttribute("d", holz(haupt, T, function (f) { return 1 + 2.7 * (T - f) * dornWeich(0.25 + T * 0.75); })); w[1].setAttribute("d", holz(neben, T2, function (f) { return 0.9 + 1.2 * (T2 - f) * T2; }));
    svg.querySelectorAll(".teil").forEach(function (el) {
      var t = P.teile[+el.dataset.i], beere = t.art === "b", x = (ms - t.ms - (beere ? 500 : 0)) / (beere ? 1500 : 1500), g = dornWeich(x); if (x <= 0) { el.setAttribute("opacity", 0); return; }
      var stelle = t.neben ? neben : haupt, f = t.neben ? Math.min(t.f, T2) : dornStelle(t.f, T), a = stelle(f), c = Math.cos(a[2]), n = Math.sin(a[2]), px = a[0] + (t.dx * c - t.dy * n) * g, py = a[1] + (t.dx * n + t.dy * c) * g, wo = "translate(" + px.toFixed(2) + " " + py.toFixed(2) + ")"; el.setAttribute("opacity", Math.min(1, x * 8).toFixed(2));
      if (beere) { // schwillt an und reift: Grün → Gelb → Orange
        var gr = 0.12 + 0.88 * g, reif = dornWeich((x - 0.25) / 0.75), von = reif < 0.5 ? [150, 170, 84] : [242, 176, 58], bis = reif < 0.5 ? [242, 176, 58] : t.i % 3 ? [240, 122, 20] : [232, 108, 12], q = (reif * 2) % 1; if (reif === 1) q = 1;
        el.setAttribute("transform", wo + " rotate(" + (a[2] * 57.3).toFixed(2) + ") scale(" + gr.toFixed(3) + ")"); el.firstChild.setAttribute("fill", "rgb(" + von.map(function (v, k) { return Math.round(v + (bis[k] - v) * q); }).join(",") + ")"); return;
      }
      // Blatt: erst schmale Knospe in Wuchsrichtung, dann länger, zuletzt breit und zur Seite geklappt
      var v = stelle(Math.max(0, f - 0.02)), richt = Math.atan2(a[1] - v[1], a[0] - v[0]) * 57.3, ziel = t.w + a[2] * 57.3, zu = ((richt - ziel) % 360 + 540) % 360 - 180, offen = dornWeich((x - 0.15) / 0.85), boe = still ? 0 : dornBoe(s - f * 0.28), weht = still ? 0 : g * ((3 + 5 * boe) * Math.sin(s * 2.6 + t.i * 1.7) + 6 * boe * Math.sin(s * 11 + t.i * 2.3) + 9 * boe * (t.w > -48 && t.w < 132 ? 1 : -0.4));
      el.setAttribute("transform", wo + " rotate(" + (ziel + zu * 0.85 * (1 - offen) + weht).toFixed(2) + ") scale(" + (0.1 + 0.9 * g).toFixed(3) + " " + (0.06 + 0.94 * offen * (still ? 1 : 1 - (0.05 + 0.25 * boe) * Math.abs(Math.sin(s * 5 + t.i)))).toFixed(3) + ")");
    });
    svg.classList.toggle("fertig", ms >= DORN_FERTIG);
  }
  function dornZeichnung(ort, bewegt) { // gezeichnete Fassung: ohne Netz oder wenn das Gerät das Video nicht kann
    if (!ort.isConnected || ort.querySelector("svg")) return; ort.innerHTML = dornSvg(); var svg = ort.firstChild, an = null; if (ruhig.matches && !bewegt) { dornMalen(svg, 1e5, true); return; }
    var bild = function (jetzt) { if (!svg.isConnected) return; if (an === null) an = jetzt; dornMalen(svg, jetzt - an, false); requestAnimationFrame(bild); }; dornMalen(svg, 0, false); requestAnimationFrame(bild);
  }
  // Gemalte Fassung aus Blender (eigenes Modell, tools/sanddorn/): links im Bild die Farbe, rechts die Deckkraft. Zusammengesetzt auf der Leinwand, so passt sie auf jede Farbwelt, hell und dunkel.
  // Kein <video>: iOS startet unsichtbare Videos nicht und im Stromsparmodus gar keins (Jakobs iPhone, 26.12.2026). Die App entpackt die Bilder selbst (WebCodecs) und zeigt sie im eigenen Takt; der Wind ab „wind“ läuft in Schleife.
  var DORN_BILD = "video/sanddorn-2.webp";
  function dornWaechst() { return '<div class="dornbuehne" aria-hidden="true"></div>'; }
  function dornGl(cv) { // gibt eine Funktion zurück, die das aktuelle Videobild malt; null = geht nicht
    var g = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
    var teil = function (art, text) { var x = g.createShader(art); g.shaderSource(x, text); g.compileShader(x); return x; }, p = g.createProgram();
    g.attachShader(p, teil(g.VERTEX_SHADER, "attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"));
    g.attachShader(p, teil(g.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float x=clamp(u.x,.002,.998)*.5;float d=smoothstep(.03,.97,texture2D(t,vec2(x+.5,u.y)).g);gl_FragColor=vec4(min(texture2D(t,vec2(x,u.y)).rgb,vec3(d)),d);}"));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); var o = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(o); g.vertexAttribPointer(o, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (w) { g.texParameteri(g.TEXTURE_2D, w[0], w[1]); });
    var um = null;
    return function (v) { // manche Safari-Fassungen nehmen das Bild nur über eine Zwischenleinwand
      if (!um) { var gut = true; try { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); gut = !g.getError(); } catch (e) { gut = false; } if (!gut) { um = document.createElement("canvas"); um.width = v.displayWidth; um.height = v.displayHeight; } }
      if (um) { um.getContext("2d").drawImage(v, 0, 0, um.width, um.height); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, um); }
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    };
  }
  function dornStrom(ort, fehlt) {
    var cv = document.createElement("canvas"), malen, dek, kopf, daten = null, da = 0, ab = 0, stelle = [], fertig = [], rein = 0, raus = 0, start = null, aus = false, uhr, leer = 0; cv.width = 720; cv.height = 1128; cv.className = "gemalt";
    var ende = function (weiter) { if (aus) return; aus = true; clearTimeout(uhr); fertig.forEach(function (f) { f.close(); }); fertig = []; if (dek && dek.state !== "closed") { try { dek.close(); } catch (e) { /* schon zu */ } } if (weiter && ort.isConnected) { ort.innerHTML = ""; fehlt(); } };
    var pech = function () { ende(true); };
    try { malen = typeof VideoDecoder === "function" && typeof EncodedVideoChunk === "function" && dornGl(cv); } catch (e) { malen = null; } if (!malen) { fehlt(); return; }
    var quelle = function (n) { var N = kopf.g.length; return n < N ? n : kopf.wind + (n - N) % (N - kopf.wind); };
    var los = function (k) { // Kopf ist da
      kopf = k; var s = ab; kopf.g.forEach(function (g) { stelle.push(s); s += g; }); var c = { codec: kopf.codec, codedWidth: kopf.w, codedHeight: kopf.h, optimizeForLatency: true }; if (kopf.b) c.description = Uint8Array.from(atob(kopf.b), function (x) { return x.charCodeAt(0); });
      return VideoDecoder.isConfigSupported(c).then(function (r) { if (aus) return; if (!r.supported) { pech(); return; } dek = new VideoDecoder({ output: function (f) { raus++; if (aus) f.close(); else fertig.push(f); }, error: pech }); dek.configure(c); requestAnimationFrame(bild); });
    };
    var bild = function (jetzt) {
      if (aus) return; if (!ort.isConnected) { ende(); return; }
      try {
        while (rein - raus + fertig.length < 8 && fertig.length < 4) { var q = quelle(rein), v = stelle[q]; if (v + kopf.g[q] > da) break; dek.decode(new EncodedVideoChunk({ type: kopf.k.indexOf(q) >= 0 ? "key" : "delta", timestamp: Math.round(rein * 1e6 / kopf.fps), data: daten.subarray(v, v + kopf.g[q]) })); rein++; }
        if (start !== null && !fertig.length && ++leer > 240) { pech(); return; } // bleibt stehen: rund 4 Sekunden kein neues Bild
        if (fertig.length) {
          leer = 0;
          if (start === null) start = jetzt - fertig[0].timestamp / 1000; if ((jetzt - start) * 1000 - fertig[0].timestamp > 250000) start = jetzt - fertig[0].timestamp / 1000; // nach einer Pause oder Netzlücke dort weiter, wo es war
          var soll = (jetzt - start) * 1000, f = null;
          while (fertig.length && fertig[0].timestamp <= soll + 2000) { if (f) f.close(); f = fertig.shift(); }
          if (f) { malen(f); cv.dataset.n = Math.round(f.timestamp * kopf.fps / 1e6); f.close(); if (!cv.isConnected) { clearTimeout(uhr); ort.innerHTML = ""; ort.appendChild(cv); } }
        }
      } catch (e) { pech(); return; }
      requestAnimationFrame(bild);
    };
    uhr = setTimeout(pech, 4000); // Netz zu langsam oder das Gerät liefert keine Bilder
    fetch("video/sanddorn-2.bin").then(function (r) {
      if (!r.ok || !r.body) throw new Error("Film fehlt"); var l = r.body.getReader(), stuecke = [];
      var weiter = function (x) {
        if (aus) { l.cancel().catch(function () {}); return; } if (x.done) { if (!kopf || stelle.length && da < stelle[stelle.length - 1] + kopf.g[kopf.g.length - 1]) throw new Error("Film unvollständig"); return; }
        if (!daten) { // erst den Kopf zusammensetzen, dann ist die Gesamtgröße bekannt
          stuecke.push(x.value); da += x.value.length; var alles = new Uint8Array(da), p = 0; stuecke.forEach(function (t) { alles.set(t, p); p += t.length; }); var n = da > 4 ? new DataView(alles.buffer).getUint32(0) : 1e9;
          if (da >= 4 + n) { ab = 4 + n; var k = JSON.parse(new TextDecoder().decode(alles.subarray(4, ab))); daten = new Uint8Array(ab + k.g.reduce(function (a, b) { return a + b; }, 0)); daten.set(alles.subarray(0, daten.length)); los(k).catch(pech); }
        } else { daten.set(x.value.subarray(0, daten.length - da), da); da += x.value.length; }
        return l.read().then(weiter);
      };
      return l.read().then(weiter);
    }).catch(pech);
  }
  function dornLos() {
    var ort = $("#layer .dornbuehne"); if (!ort) return; var gezeichnet = function () { dornZeichnung(ort); };
    if (!ruhig.matches) { if (navigator.onLine === false) gezeichnet(); else dornStrom(ort, gezeichnet); return; }
    // „Bewegung reduzieren“: fertiges Bild, wachsen nur auf Wunsch
    var b = new Image(), an = document.createElement("button"); b.onerror = gezeichnet; b.className = "gemalt still"; b.alt = ""; b.src = DORN_BILD; ort.removeAttribute("aria-hidden"); ort.appendChild(b); an.className = "btn soft dornan"; an.dataset.a = "einf-dorn"; an.textContent = "Wachsen lassen"; ort.appendChild(an);
  }
  function dornAn() { var ort = $("#layer .dornbuehne"); if (!ort) return; var an = ort.querySelector(".dornan"); if (an) an.remove(); dornStrom(ort, function () { ort.innerHTML = ""; dornZeichnung(ort, true); }); }
