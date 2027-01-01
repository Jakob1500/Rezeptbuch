  // ------------------------------------------------------------------ Einführung: Was passiert mit meinen Daten? (Jakob, 26.12.2026)
  // Jeder Satz muss stimmen. Ändert sich, was die App nach außen schickt (03b-netz.js, 11-gelerntes.js, 16-einwilligung.js), diese Seite mit ändern.
  // Drei kleine Seiten mit dem Wichtigsten, alles Genaue hinter „Genau nachlesen“ (Jakob, 28.12.2026)
  function datenZeilen(l) { return '<div class="group datenliste">' + l.map(function (z) { return '<div class="row">' + ic(z[0]) + '<span class="main"><span class="title">' + z[1] + '</span><span class="sub">' + z[2] + '</span></span></div>'; }).join("") + '</div>'; }
  // Der Speicher als Handy mit Fächern (Jakob, 1.1.2027). Jedes Fach ist ein eigener Eintrag in der Datenbank des Browsers, siehe 03-speicher.js
  var DATEN_FACH = [["rezepte", "book", "Rezepte", "Texte, Fotos und alles, was du änderst."], ["vorrat", "jar", "Vorrat, Einkauf", "Was da ist, was fehlt und was auf dem Bon stand."], ["profil", "person", "Profil", "Name, Haushalt, Kinder und was du nicht isst."], ["kompass", "compass", "Kompass", "Was du gegessen hast. Nur, wenn du ihn nutzt."]];
  function datenHandy() {
    var auf = DATEN_FACH.filter(function (f) { return f[0] === EINF.fach; })[0];
    return '<div class="datenhandy"><div class="faecher" role="group" aria-label="Fächer im Speicher">' + DATEN_FACH.map(function (f) { return '<button data-a="einf-fach" data-k="' + f[0] + '" aria-pressed="' + (EINF.fach === f[0]) + '">' + ic(f[1]) + '<span>' + f[2] + '</span></button>'; }).join("") + '</div><p class="small" role="status">' + (auf ? auf[3] : 'Alles in deinem Gerät.') + '</p></div>' +
      '<div class="datensperre">' + ic("schloss") + '<span>Hier ist Schluss</span></div>';
  }
  function datenSeite(k) {
    if (k === "schutz") return ['So bleibt alles in der App', 'Tippe auf ein Fach. Es gibt keinen Kombüse-Server, an den es gehen könnte.', datenHandy() + datenZeilen([["cloud", "Dein Browser sperrt fremde Adressen", "Erlaubt sind nur wenige feste Adressen, etwa für die Produktsuche."]]) + einfMehrKnopf("Genau nachlesen", "daten")];
    if (k === "sensoren") return ['Standort, Stimme und Kamera', 'Die App fragt immer erst. Du kannst jedes Mal Nein sagen.', datenZeilen([
      ["compass", "Dein Standort", "Bleibt auf dem Gerät, ohne Verlauf."],
      ["mikro", "Deine Stimme", "Dein Gerät versteht sie selbst. Der Ton wird danach verworfen."],
      ["camera", "Deine Kamera", "Bilder von Bon und Barcode bleiben auf dem Gerät."]])];
    if (k === "aussen") return ['Wann etwas nach außen geht', 'Nur dann. Und wenn du selbst etwas teilst.', datenZeilen([
      ["cloud", "App öffnen", "GitHub liefert sie aus und sieht deine Internet-Adresse."],
      ["link", "Rezept holen", "Dein iPhone ruft den Beitrag ab."],
      ["search", "Produkt suchen oder scannen", "Suchwort oder Nummer gehen an Open Food Facts."],
      ["tap", "„An Jakob schicken“", "Gehört zum Test. Nie dein Name, Fotos, Standort oder etwas über Kinder."]]) + einfMehrKnopf("Genau nachlesen", "daten")];
    return ['Deine Daten bleiben bei dir', 'Gleich fragt dich die App ein paar Dinge. Deine Antworten bleiben auf diesem Gerät.', datenZeilen([
      ["jar", "Gespeichert wie deine Fotos", "Alles liegt nur auf deinem Gerät, auch ohne Internet."],
      ["person", "Deshalb kein Konto", "Keine E-Mail, kein Passwort, keine Werbung."],
      ["cloud", "Neues Handy?", "Nimm eine Sicherung mit. Löschst du die App ohne Sicherung, ist alles weg."],
      ["trash", "Du bestimmst", "Alles lässt sich ändern und löschen."]])];
  }
  function datenGenau() {
    return datenZeilen([
        ["jar", "Gespeichert nur auf deinem Gerät", "Rezepte, Vorrat, Einkaufsliste, dein Name, Angaben zu deinen Kindern und was du nicht isst. Es gibt keinen Kombüse-Server, auf dem sie liegen könnten."],
        ["person", "Kein Konto, keine Werbung", "Keine E-Mail, kein Passwort, keine Werbefirmen, die mitlesen."],
        ["schloss", "Fremde Adressen sind gesperrt", "Die App darf nur wenige fest eingetragene Adressen abrufen. Alles andere blockiert dein Browser, auch fremden Code."],
        ["file", "So ist der Speicher gebaut", "Eine Datenbank im Browser deines Geräts, mit eigenem Fach für Rezepte, Vorrat, Einkauf, Profil und Kompass. Webseiten anderer Anbieter kommen nicht heran."],
        ["schloss", "Was du selbst schützt", "Die Fächer und deine Sicherungsdatei sind nicht extra verschlüsselt. Davor steht die Sperre deines Geräts, also Code oder Gesicht."],
        ["compass", "Dein Standort bleibt auf dem Gerät", "Läden sucht die App auf dem Gerät, ohne Verlauf. Gespeichert wird ein Ort nur, wenn du einen Laden selbst merkst."],
        ["mikro", "Deine Stimme bleibt auf dem Gerät", "Beim Kochen und im Vorrat hört die App nur zu, wenn du es antippst. Die Spracherkennung läuft auf deinem Gerät, der Ton wird danach verworfen. Dafür lädt sie einmal eine Datei von derselben Adresse wie die App."],
        ["camera", "Kamerabilder bleiben auf dem Gerät", "Bon und Barcode liest dein Gerät selbst. Beim Barcode geht nur die Nummer hinaus."],
        ["trash", "Du bestimmst", "Du kannst alles ändern und löschen. Eine Sicherung legst du selbst dort ab, wo du willst."]]) +
      '<h2 class="einffrage">Wann doch etwas nach außen geht</h2><p class="small muted">Nur in diesen Fällen, und nur das, was dabeisteht:</p>' +
      datenZeilen([
        ["cloud", "Beim Öffnen der App", "GitHub liefert die App aus und sieht dabei deine Internet-Adresse, wie jede Webseite. Deine Inhalte sieht es nicht."],
        ["link", "Wenn du ein Rezept holst", "Dein iPhone ruft den Beitrag oder Blog ab, wie beim normalen Öffnen."],
        ["search", "Wenn du ein Produkt suchst oder scannst", "Suchwort oder Strichcode-Nummer gehen an Open Food Facts in Frankreich."],
        ["share", "Wenn du selbst etwas teilst", "Ein geteilter Wochenplan oder eine Einkaufsliste enthält deinen Vornamen, falls du einen eingetragen hast."],
        ["tap", "Wenn du „An Jakob schicken“ antippst", "Das gehört zum Test: Links und Texte der Rezepte, was die App erkannt hat, deine Korrekturen, gezählte Tipps und die Zahl der Erwachsenen in deinem Haushalt. Nicht dein Name, nichts über deine Kinder, nicht deine Fotos oder dein Standort. Mehr dazu auf der Seite „Teilnahme am Test“."]]) +
      '<p class="small muted">Später nachlesen: Einstellungen → „Datenschutz und Infos“.</p>';
  }
