  // ------------------------------------------------------------------ Tastatur am Handy (Jakob, 26.12.2026)
  // Das iPhone macht die Seite beim Tippen nicht kleiner, sondern schiebt das Bild nach oben. Alles, was fest am Bildschirm hängt, rutscht dann
  // mit, und unter der Einführung kommt die App zum Vorschein. Deshalb richtet sich alles, was davor liegt, nach dem sichtbaren Teil
  // (visualViewport): --vv-t = Anfang, --vv-h = Höhe. Danach steht die Seite wieder genau da, wo sie vor dem Tippen war.
  var TASTATUR = { an: false, y: 0 };
  (function () {
    var vv = window.visualViewport, H = document.documentElement, zeit = null; if (!vv) return;
    function feld() { var a = document.activeElement; return a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || a.tagName === "INPUT" && !/^(checkbox|radio|range|file|button|submit)$/.test(a.type) || a.isContentEditable) ? a : null; }
    function davor() { return !!document.querySelector("#layer > *, #coach > *"); }
    // Feld in die Mitte seines eigenen Rollbereichs holen, ohne die ganze Seite zu bewegen
    function zeigen(f) {
      for (var p = f.parentElement; p && p !== document.body; p = p.parentElement) {
        if (p.scrollHeight <= p.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
        var a = f.getBoundingClientRect(), b = p.getBoundingClientRect(), hoch = Math.min(a.height, b.height - 24);
        if (a.top < b.top + 12 || a.top + hoch > b.bottom - 12) p.scrollTop += a.top - b.top - Math.max(12, (b.height - hoch) / 2);
        return;
      }
    }
    function stand() {
      var f = feld(), an = !!f && vv.scale < 1.05 && H.clientHeight - vv.height > 120;
      if (an) {
        H.style.setProperty("--vv-t", Math.max(0, Math.round(vv.offsetTop)) + "px"); H.style.setProperty("--vv-h", Math.round(vv.height) + "px");
        if (!TASTATUR.an) { TASTATUR.an = true; H.classList.add("tastatur"); }
        if (davor()) zeigen(f);
      } else if (TASTATUR.an) {
        TASTATUR.an = false; H.classList.remove("tastatur"); H.style.removeProperty("--vv-t"); H.style.removeProperty("--vv-h");
        // Safari lässt das Bild nach dem Schließen manchmal verschoben stehen: ein eigener Rollbefehl rückt es gerade
        if (davor() || vv.offsetTop > 1) window.scrollTo(0, TASTATUR.y);
      }
    }
    function gleich() { stand(); clearTimeout(zeit); zeit = setTimeout(stand, 320); } // noch einmal, wenn die Tastatur ganz da oder ganz weg ist
    document.addEventListener("focusin", function () { if (!TASTATUR.an) TASTATUR.y = window.scrollY; gleich(); });
    document.addEventListener("focusout", gleich); vv.addEventListener("resize", gleich); vv.addEventListener("scroll", stand);
  })();

