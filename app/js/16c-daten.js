  // ------------------------------------------------------------------ Einführung: Was passiert mit meinen Daten? (Jakob, 26.12.2026)
  // Jeder Satz muss stimmen. Ändert sich, was die App nach außen schickt (03b-netz.js, 11-gelerntes.js, 16-einwilligung.js), diese Seite mit ändern.
  function datenSeite() {
    var zeilen = function (l) { return '<div class="group datenliste">' + l.map(function (z) { return '<div class="row">' + ic(z[0]) + '<span class="main"><span class="title">' + z[1] + '</span><span class="sub">' + z[2] + '</span></span></div>'; }).join("") + '</div>'; };
    return ['Deine Daten bleiben bei dir', 'Gleich stellt dir die App ein paar Fragen. Vorher sollst du wissen, was mit deinen Antworten passiert.',
      zeilen([
        ["jar", "Gespeichert nur auf deinem Gerät", "Rezepte, Vorrat, Einkaufsliste, dein Name, Angaben zu deinen Kindern und was du nicht isst. Es gibt keinen Kombüse-Server, auf dem sie liegen könnten."],
        ["person", "Kein Konto, keine Werbung", "Keine E-Mail, kein Passwort, keine Werbefirmen, die mitlesen."],
        ["schloss", "Fremde Adressen sind gesperrt", "Die App darf nur wenige fest eingetragene Adressen abrufen. Alles andere blockiert dein Browser."],
        ["compass", "Dein Standort bleibt auf dem Gerät", "Läden sucht die App auf dem Gerät, ohne Verlauf. Gespeichert wird ein Ort nur, wenn du einen Laden selbst merkst."],
        ["trash", "Du bestimmst", "Du kannst alles ändern und löschen. Eine Sicherung legst du selbst dort ab, wo du willst."]]) +
      '<h2 class="einffrage">Wann doch etwas nach außen geht</h2><p class="small muted">Nur in diesen Fällen, und nur das, was dabeisteht:</p>' +
      zeilen([
        ["cloud", "Beim Öffnen der App", "GitHub liefert die App aus und sieht dabei deine Internet-Adresse, wie jede Webseite. Deine Inhalte sieht es nicht."],
        ["link", "Wenn du ein Rezept holst", "Dein iPhone ruft den Beitrag oder Blog ab, wie beim normalen Öffnen."],
        ["search", "Wenn du ein Produkt suchst oder scannst", "Suchwort oder Strichcode-Nummer gehen an Open Food Facts in Frankreich."],
        ["mikro", "Wenn du beim Kochen Sprache nutzt", "Dein Gerät wandelt sie in Text um. Der Ton kann dabei an Apple oder Google gehen. Die App fragt vorher."],
        ["share", "Wenn du selbst etwas teilst", "Ein geteilter Wochenplan oder eine Einkaufsliste enthält deinen Vornamen, falls du einen eingetragen hast."],
        ["tap", "Wenn du „An Jakob schicken“ antippst", "Das gehört zum Test: Links und Texte der Rezepte, was die App erkannt hat, deine Korrekturen, gezählte Tipps und die Zahl der Erwachsenen in deinem Haushalt. Nicht dein Name, nichts über deine Kinder, nicht deine Fotos oder dein Standort. Mehr dazu auf der Seite „Teilnahme am Test“."]]) +
      '<p class="small muted">Später nachlesen: Einstellungen → „Datenschutz und Infos“.</p>'];
  }
