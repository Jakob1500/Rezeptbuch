  // ------------------------------------------------------------------ Erklärungen auf Tipp (Jakob, 26.12.2026: „nicht voll mit Information, mit einem Klick öffnen, Popups im gleichen Stil“)
  // Auf der Seite steht höchstens ein kurzer Satz. Alles Längere kommt hinter erklaer() (Info-Knopf) oder erklaerZeile() (ganze Zeile).
  // Das Fenster liegt über allem, auch über einem offenen Fenster: Schließen führt genau dorthin zurück. h = fertiges HTML der App, fremder Text vorher durch esc()
  // tools/textmenge-test.js misst jede Seite und wird rot, wenn wieder zu viel Text darauf steht.
  function erklaer(titel, h, wort) { return '<button class="' + (wort ? 'link erkl' : 'ibtn erkl') + '" data-a="tipp-auf" data-t="' + esc(titel) + '" data-h="' + esc(h) + '" aria-haspopup="dialog"' + (wort ? '>' + ic("info") + wort : ' aria-label="Erklärung: ' + esc(titel) + '">' + ic("info")) + '</button>'; }
  function erklaerZeile(icon, titel, sub, fenster, h, kl) { return '<div class="group' + (kl ? ' ' + kl : '') + '"><button class="row" data-a="tipp-auf" data-t="' + esc(fenster) + '" data-h="' + esc(h) + '" aria-haspopup="dialog">' + ic(icon) + '<span class="main"><span class="title">' + esc(titel) + '</span><span class="sub">' + esc(sub) + '</span></span>' + ic("chev", "chev") + '</button></div>'; }
  var TIPP = { von: null };
  function tippAuf(titel, h, von) {
    var T = $("#tipp"); TIPP.von = von || null;
    T.innerHTML = '<div class="scrim" data-a="tipp-zu"><span class="schleier" aria-hidden="true"></span><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(titel) + '" tabindex="-1" data-stop="1"><span class="grab" aria-hidden="true"></span><h2>' + esc(titel) + '</h2><div class="erkltext">' + geraetWort(h) + '</div><button class="btn soft" data-a="tipp-zu">Schließen</button></div></div>';
    var sh = T.querySelector(".sheet"), sl = T.querySelector(".schleier"); try { sh.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    rein(sh, "translateY(100%)", 400, KURVE.fenster); lauf(sl, { opacity: 0 }, { opacity: 1 }, 300, "ease");
    ziehbar(sh, { flaeche: sh.closest(".scrim"), schleier: sl, zu: function (v) { tippZu(false, v); } });
  }
  function tippZu(sofort, schwung) {
    var T = $("#tipp"), alt = T.firstElementChild, von = TIPP.von; if (!alt || alt.hasAttribute("inert")) return; TIPP.von = null; EBENE.zu = Date.now(); if (alt.querySelector(".sprhoer")) sprStopp();
    if (von && von.isConnected) try { von.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    var sh = alt.querySelector(".sheet"), weg = function () { if (alt.parentNode) alt.remove(); }; if (sofort || !sh.animate || document.hidden) { weg(); return; }
    alt.setAttribute("inert", ""); alt.style.pointerEvents = "none"; var y = hoeheJetzt(sh), h = sh.offsetHeight, sl = alt.querySelector(".schleier"), op = getComputedStyle(sl).opacity, ms = schwung ? Math.max(140, Math.min(260, (h - y) / schwung)) : 260; stopp(sh); stopp(sl);
    if (ruhig.matches) lauf(sh, { opacity: 1 }, { opacity: 0 }, ms = 150, "ease", true); else lauf(sh, { transform: "translateY(" + y + "px)" }, { transform: "translateY(" + h + "px)" }, ms, schwung ? KURVE.raus : KURVE.fenster, true);
    lauf(sl, { opacity: op }, { opacity: 0 }, ms, "ease", true); setTimeout(weg, ms);
  }
