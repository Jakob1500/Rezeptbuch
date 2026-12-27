  // ------------------------------------------------------------------ Druckbewegung (Regeln: BEWEGUNG.md)
  // iPhone nimmt „:active“ bei einem kurzen Tipp sofort wieder weg, und viele Knöpfe werden beim Tippen neu gezeichnet.
  // Darum gibt die App die Rückmeldung selbst: sofort hinein, mindestens 90 ms sichtbar, dann sanft zurück –
  // auch dann, wenn an der Stelle inzwischen ein neu gezeichneter Knopf steht.
  (function () {
    var WAS = 'button, summary, a[href], label.row, label.btn, [data-a]:not(.scrim):not(.sheet)', HALTEN = 90, jetzt = null;
    function tiefe(el) { var b = el.offsetWidth; return el.matches(".dabtn, .toggle, .check, .iconbtn, .ibtn") ? .86 : el.matches(".row, .group > *, label.row") ? .985 : b < 130 ? .93 : b < 230 ? .955 : .97; }
    function spur(el) { return Array.prototype.map.call(el.attributes, function (a) { return /^data-/.test(a.name) ? a.name + "=" + a.value : ""; }).join("|") + "#" + el.tagName; }
    function finde(a) {
      if (a.el.isConnected) return a.el; if (!a.art) return null;
      var l = document.querySelectorAll('[data-a="' + a.art + '"]'), n = Array.prototype.filter.call(l, function (x) { return spur(x) === a.spur; });
      return n[0] || (l.length === 1 ? l[0] : null);
    }
    function los(a, sofort) {
      if (!a || a.aus) return; a.aus = true;
      setTimeout(function () {
        var el = finde(a); if (a.lauf) a.lauf.cancel(); a.el.classList.remove("drueckt"); if (!el || ruhig.matches || !el.animate) return;
        if (!sofort || el === a.el) el.animate([{ scale: String(a.s) }, { scale: "1" }], { duration: 240, easing: KURVE.raus });
      }, sofort ? 0 : Math.max(0, HALTEN - (performance.now() - a.t)));
    }
    document.addEventListener("pointerdown", function (ev) { UI.finger = Date.now();
      if (ev.button > 0 || jetzt && !jetzt.aus && ev.isPrimary === false) return; if (jetzt) los(jetzt, true); jetzt = null;
      var el = ev.target.closest && ev.target.closest(WAS); if (!el || el.disabled || el.getAttribute("aria-disabled") === "true" || el.matches(".spot-ring, .punkt")) return;
      var a = jetzt = { el: el, art: el.dataset.a || "", spur: spur(el), t: performance.now(), s: tiefe(el), x: ev.clientX, y: ev.clientY };
      el.classList.add("drueckt"); if (!ruhig.matches && el.animate) a.lauf = el.animate([{ scale: "1" }, { scale: String(a.s) }], { duration: 90, easing: "ease-out", fill: "forwards" });
    }, { passive: true, capture: true });
    document.addEventListener("pointermove", function (ev) { if (jetzt && !jetzt.aus && Math.hypot(ev.clientX - jetzt.x, ev.clientY - jetzt.y) > 10) los(jetzt, true); }, { passive: true, capture: true });
    ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { los(jetzt, n === "pointercancel"); }, { passive: true, capture: true }); });
  })();
