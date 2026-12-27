  // ------------------------------------------------------------------ Vor der ersten Kamera-Frage des iPhones sagt die App, wofür und was mit dem Bild passiert (Jakob, 28.12.2026)
  // Einmal je Zweck, danach ohne Umweg. Jeder Satz hier muss stimmen: tools/kamera-test.js prüft, dass kein Bild das Gerät verlässt.
  var KAMERA = {
    bon: { kurz: "Das Foto bleibt auf deinem Gerät.", ohne: "bon-text", mehr: ["Die App braucht die Kamera nur, um den Bon zu lesen.", "Gelesen wird auf deinem Gerät, das Foto speichert sie nicht.", "Niemand bekommt das Foto oder den Text, auch wir nicht."] },
    barcode: { kurz: "Das Bild bleibt auf deinem Gerät. Nur die Produktnummer geht ins Netz.", ohne: "kamera-ohne", mehr: ["Die App braucht die Kamera nur, um den Strichcode zu lesen.", "Gelesen wird auf deinem Gerät, das Bild speichert sie nicht.", "Die Nummer geht an Open Food Facts, einen gemeinnützigen Verein. Von dort kommt der Name des Produkts."] }
  };
  function kameraErst(art) { // true = Hinweis steht da, Kamera noch nicht öffnen
    if (S.meta.kameraOk && S.meta.kameraOk[art]) return false; var k = KAMERA[art];
    sheet('<h2>Kamera erlauben?</h2><p>' + esc(k.kurz) + '</p>' + erklaer("Was passiert mit dem Bild?", '<ul class="kamliste">' + k.mehr.map(function (t) { return '<li>' + ic("check") + '<span>' + esc(t) + '</span></li>'; }).join("") + '</ul><p>Dein Gerät fragt gleich vielleicht noch einmal. Tippe dort auf „Erlauben“.</p>', "Mehr dazu") +
      '<button class="btn accent" data-a="kamera-ok" data-k="' + art + '">' + ic("camera") + 'Weiter</button><button class="btn soft" data-a="' + k.ohne + '">Ohne Kamera</button>');
    return true;
  }
  function kameraOk(art) { if (!KAMERA[art]) return; (S.meta.kameraOk = S.meta.kameraOk || {})[art] = 1; save("meta"); if (art === "bon") { closeSheet(true); bonSheet(UI.bonPlusMerk); } else barcodeSheet(); }
