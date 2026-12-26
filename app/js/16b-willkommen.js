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
  function dornZeichnung(ort) { // gezeichnete Fassung: ohne Netz oder wenn das Gerät das Video nicht kann
    if (!ort.isConnected || ort.querySelector("svg")) return; ort.innerHTML = dornSvg(); var svg = ort.firstChild, an = null; if (ruhig.matches) { dornMalen(svg, 1e5, true); return; }
    var bild = function (jetzt) { if (!svg.isConnected) return; if (an === null) an = jetzt; dornMalen(svg, jetzt - an, false); requestAnimationFrame(bild); }; dornMalen(svg, 0, false); requestAnimationFrame(bild);
  }
  // Gemalte Fassung aus Blender (eigenes Modell, tools/sanddorn/): links im Video die Farbe, rechts die Deckkraft. Zusammengesetzt auf der Leinwand, so passt sie auf jede Farbwelt, hell und dunkel.
  // Ab DORN_WIND weht der Zweig in einer Schleife; zwei Spieler wechseln sich ab, damit beim Zurückspringen nichts stockt.
  var DORN_FILM = "video/sanddorn-1.mp4", DORN_BILD = "video/sanddorn-1.webp", DORN_WIND = 6.6;
  function dornWaechst() { return '<div class="dornbuehne" aria-hidden="true"></div>'; }
  function dornGl(cv) { // gibt eine Funktion zurück, die das aktuelle Videobild malt; null = geht nicht
    var g = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
    var teil = function (art, text) { var x = g.createShader(art); g.shaderSource(x, text); g.compileShader(x); return x; }, p = g.createProgram();
    g.attachShader(p, teil(g.VERTEX_SHADER, "attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"));
    g.attachShader(p, teil(g.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float x=clamp(u.x,.002,.998)*.5;float d=smoothstep(.03,.97,texture2D(t,vec2(x+.5,u.y)).g);gl_FragColor=vec4(min(texture2D(t,vec2(x,u.y)).rgb,vec3(d)),d);}"));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); var o = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(o); g.vertexAttribPointer(o, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (w) { g.texParameteri(g.TEXTURE_2D, w[0], w[1]); });
    return function (v) { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
  }
  function dornLos() {
    var ort = $("#layer .dornbuehne"), cv, malen, A, B, uhr, aus = false; if (!ort) return;
    var standbild = function () { var b = new Image(); b.onerror = function () { dornZeichnung(ort); }; b.className = "gemalt still"; b.alt = ""; b.src = DORN_BILD; ort.innerHTML = ""; ort.appendChild(b); };
    if (navigator.onLine === false) { dornZeichnung(ort); return; } if (ruhig.matches) { standbild(); return; }
    cv = document.createElement("canvas"); cv.width = 720; cv.height = 1128; cv.className = "gemalt"; try { malen = dornGl(cv); } catch (e) { malen = null; } if (!malen) { dornZeichnung(ort); return; }
    var ende = function (weiter) { if (aus) return; aus = true; clearTimeout(uhr); document.removeEventListener("visibilitychange", wach); [A, B].forEach(function (v) { if (v) { v.pause(); v.removeAttribute("src"); v.load(); } }); if (weiter && ort.isConnected) weiter(ort); };
    var spieler = function () { var v = document.createElement("video"); v.muted = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = DORN_FILM; v.addEventListener("ended", wechsel); ort.appendChild(v); return v; };
    var los = function (v, fehl) { var p = v.play(); if (p && p.catch) p.catch(function () { if (!aus && fehl) fehl(); }); };
    var wechsel = function () { if (aus) return; var alt = A; if (!B) { A.currentTime = DORN_WIND; los(A); return; } A = B; B = alt; los(A); B.currentTime = DORN_WIND; };
    var wach = function () { if (!document.hidden && !aus && A.paused) los(A); };
    var bild = function () {
      if (aus) return; if (!ort.isConnected) { ende(); return; }
      if (A.readyState >= 2 && !A.seeking) { try { malen(A); } catch (e) { ende(dornZeichnung); return; } if (!cv.dataset.da) { cv.dataset.da = 1; clearTimeout(uhr); } if (A.currentTime > 3 && !B) { B = spieler(); B.currentTime = DORN_WIND; } if (A.currentTime >= DORN_WIND) cv.dataset.weht = 1; }
      requestAnimationFrame(bild);
    };
    ort.appendChild(cv); A = spieler(); A.addEventListener("error", function () { ende(dornZeichnung); }); document.addEventListener("visibilitychange", wach);
    uhr = setTimeout(function () { ende(dornZeichnung); }, 3000); // Netz zu langsam
    los(A, function () { ende(standbild); }); requestAnimationFrame(bild); // Stromsparmodus lässt kein Video von selbst laufen: dann das fertige Bild
  }
