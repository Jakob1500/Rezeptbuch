// Tests für den Stimme-Kern. Ausführen: node tests/stimme.test.js
const K = require("../kern/stimme-kern.js"); let ok = 0, bad = 0;
const gleich = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(a) + "  statt " + JSON.stringify(b)); } };
const art = (t, a, mehr) => { const b = K.befehl(t); gleich("„" + t + "“", b && Object.assign({}, b), a ? Object.assign({ art: a }, mehr) : null); };
[["200 g Mehl und 2 EL Öl", "200 Gramm Mehl und 2 Esslöffel Öl"], ["Bei 180 °C 3–4 Min. backen", "Bei 180 Grad 3 bis 4 Minuten backen"], ["1 1/2 TL Salz", "eineinhalb Teelöffel Salz"], ["½ Zwiebel", "halbe Zwiebel"], ["ca. 1 l Wasser", "etwa 1 Liter Wasser"], ["2½ EL Zucker", "2einhalb Esslöffel Zucker"], ["1 Min. rühren", "1 Minute rühren"], ["Glasig dünsten. Gut rühren.", "Glasig dünsten. Gut rühren."]].forEach(x => gleich("vorlesen " + x[0], K.vorlesen(x[0]), x[1]));
["Weiter", "okay weiter", "nächster Schritt", "Fertig", "erledigt", "hab ich"].forEach(t => art(t, "weiter"));
["zurück", "geh einen Schritt zurück", "vorheriger Schritt"].forEach(t => art(t, "zurueck"));
["nochmal", "noch einmal bitte", "Wie bitte?", "wiederholen", "lies vor", "wiederhole das"].forEach(t => art(t, "nochmal"));
["Was brauche ich?", "Welche Zutaten?", "was brauche ich jetzt", "was kommt da rein"].forEach(t => art(t, "zutaten"));
art("alle Zutaten", "alle-zutaten"); art("Was kommt danach?", "danach"); art("Was kommt als nächstes", "danach");
art("Wie viel Salz?", "menge", { zutat: "salz" }); art("Wie viel Mehl brauche ich?", "menge", { zutat: "mehl" }); art("wieviele Eier kommen da rein", "menge", { zutat: "eier" });
art("Timer 10 Minuten", "timer", { min: 10 }); art("Stell einen Timer auf zwanzig Minuten", "timer", { min: 20 }); art("stelle einen Wecker auf fünfundzwanzig Minuten", "timer", { min: 25 }); art("Timer eineinhalb Stunden", "timer", { min: 90 }); art("Timer eine Stunde und zehn Minuten", "timer", { min: 70 }); art("Timer eine halbe Stunde", "timer", { min: 30 }); art("Timer starten", "timer", { min: null });
art("Timer stopp", "timer-weg"); art("Timer aus", "timer-weg"); art("Wie lange noch?", "timer-rest"); art("Wie lange?", "dauer"); art("Wie heiß muss der Ofen sein", "temperatur"); art("Wie viel Grad?", "temperatur");
art("Schritt drei", "schritt", { n: 3 }); art("gehe zu Schritt 4", "schritt", { n: 4 }); art("zum dritten Schritt", "schritt", { n: 3 }); art("von vorne", "anfang"); art("letzter Schritt", "ende"); art("Welcher Schritt ist das", "wo");
art("langsamer", "langsamer"); art("schneller bitte", "schneller"); art("Stopp", "still"); art("sei leise", "still"); art("Mikrofon aus", "mikro-aus"); art("Kochmodus beenden", "beenden"); art("Was kann ich sagen?", "hilfe"); art("Hey Kombüse", "hilfe"); art("Kombüse weiter", "weiter");
art("Kannst du mir mal bitte das große Messer aus der Schublade geben ich komme nicht ran", null); art("schmeckt gut", null); art("", null);
gleich("Zutat Tomaten", K.zutatFinden([{ name: "Gehackte Tomaten" }, { name: "Tofu" }], "Tomate").length, 1); gleich("Zutat Mehl", K.zutatFinden([{ name: "Weizenmehl" }], "mehl").length, 1); gleich("Zutat Ei ≠ Reis", K.zutatFinden([{ name: "Reis" }, { name: "Eier" }], "Eier").map(x => x.name), ["Eier"]);
gleich("Grad", K.grad("Den Ofen auf 180 °C Umluft vorheizen"), "180 Grad Umluft"); gleich("Häppchen", K.haeppchen("a ".repeat(300)).every(x => x.length <= 190), true);
console.log("Stimme-Kern: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
