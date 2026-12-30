// Links in kopierten Nachrichten: finden, säubern, einordnen (kern/nachricht-kern.js)
const N = require("../kern/nachricht-kern.js"); let ok = 0, bad = 0;
const F = [
  // Automatische Antwort eines Creators nach einem Kommentar (Muster vom Nutzer, 30.12.2026; Adresse geändert)
  ["Hey, thanks for commenting. Here's the link to the recipe. Hope you like it! ☺️\n\nhttps://blog-beispiel.com/persian-rich-walnut-and-aubergine-stew", "blog https://blog-beispiel.com/persian-rich-walnut-and-aubergine-stew"],
  ["Schau mal, das müssen wir kochen: https://www.kochwelt-beispiel.de/rezepte/linsensuppe.", "blog https://www.kochwelt-beispiel.de/rezepte/linsensuppe"],
  ["(https://blog-beispiel.de/rezept/)", "blog https://blog-beispiel.de/rezept/"],
  ["https://blog-beispiel.de/kuchen_(vegan)", "blog https://blog-beispiel.de/kuchen_(vegan)"],
  ["Rezept (siehe https://blog-beispiel.de/kuchen_(vegan)), lecker!", "blog https://blog-beispiel.de/kuchen_(vegan)"],
  ["„https://blog-beispiel.de/suppe“ sagt Oma", "blog https://blog-beispiel.de/suppe"],
  ["www.blog-beispiel.de/suppe!", "blog https://www.blog-beispiel.de/suppe"],
  ["guck blog-beispiel.de/suppe", "blog https://blog-beispiel.de/suppe"],
  ["Blog-Beispiel.DE/suppe", "blog https://blog-beispiel.de/suppe"],
  ["https://blog-beispiel.de/suppe?utm_source=whatsapp&fbclid=abc&print=1#zutaten", "blog https://blog-beispiel.de/suppe?print=1"],
  ["https://blog-beispiel.de/suppe https://blog-beispiel.de/suppe?utm_medium=x", "blog https://blog-beispiel.de/suppe"],
  ["https://blog-beispiel.de/?p=1234", "blog https://blog-beispiel.de/?p=1234"],
  ["https://blog-beispiel.de/suppe\u200b\nLG", "blog https://blog-beispiel.de/suppe"],
  ["https://blog-beispiel.de/k%C3%BCrbis-suppe", "blog https://blog-beispiel.de/k%C3%BCrbis-suppe"],
  ["https://blog-beispiel.de/kürbis-suppe", "blog https://blog-beispiel.de/k%C3%BCrbis-suppe"],
  ["*https://blog-beispiel.de/suppe*", "blog https://blog-beispiel.de/suppe"],
  ["https://example.co.uk/soup", "blog https://example.co.uk/soup"],
  ["Omg 😍 https://www.instagram.com/reel/AbC_12-x/?igsh=MWx0 heute Abend?", "instagram https://www.instagram.com/reel/AbC_12-x/"],
  ["https://instagram.com/koch.beispiel/reel/AbC/", "instagram https://www.instagram.com/reel/AbC/"],
  ["https://www.instagram.com/p/XyZ", "instagram https://www.instagram.com/p/XyZ/"],
  ["https://instagr.am/p/XyZ/", "instagram https://www.instagram.com/p/XyZ/"],
  ["https://www.instagram.com/share/reel/BAx9", "instagram https://www.instagram.com/share/reel/BAx9/"],
  ["https://www.instagram.com/share/BAx9?igsh=1", "instagram https://www.instagram.com/share/BAx9/"],
  ["https://www.instagram.com/koch.beispiel/", "profil https://www.instagram.com/koch.beispiel/"],
  ["https://l.instagram.com/?u=https%3A%2F%2Fblog-beispiel.de%2Fsuppe%3Futm_source%3Dig&e=AT0", "blog https://blog-beispiel.de/suppe"],
  ["https://www.google.com/url?q=https://blog-beispiel.de/suppe&sa=D", "blog https://blog-beispiel.de/suppe"],
  ["https://www.google.com/url?q=javascript:alert(1)", ""],
  ["https://vm.tiktok.com/ZGabc/", "netz https://vm.tiktok.com/ZGabc/"],
  ["https://youtu.be/abc", "netz https://youtu.be/abc"], ["https://pin.it/abc", "netz https://pin.it/abc"], ["https://de.pinterest.com/pin/1/", "netz https://de.pinterest.com/pin/1/"],
  ["https://pinata-beispiel.de/rezept", "blog https://pinata-beispiel.de/rezept"], ["https://fox.com/rezept", "blog https://fox.com/rezept"],
  ["https://www.amazon.de/dp/B00", "fremd https://www.amazon.de/dp/B00"], ["https://maps.apple.com/?q=x", "fremd https://maps.apple.com/?q=x"], ["https://docs.google.com/document/d/1", "fremd https://docs.google.com/document/d/1"],
  ["https://blog-beispiel.de/foto.jpg", "fremd https://blog-beispiel.de/foto.jpg"],
  ["https://blog-beispiel.de", "start https://blog-beispiel.de/"],
  ["http://192.168.0.1/admin", ""], ["http://localhost/x", ""], ["https://router.local/x", ""], ["https://ich:geheim@blog-beispiel.de/x", ""], ["https://blog-beispiel.de:8443/x", ""],
  ["schreib an lena@blog-beispiel.de/privat oder ruf an", ""], ["1/2 TL Salz, 3.5 g Hefe, ca. 20 Min./Seite, z.B./oder", ""], ["javascript:alert(1)", ""], ["", ""], ["Bin in 5 min da", ""],
  ["1. https://a-beispiel.de/eins 2. https://b-beispiel.de/zwei, 3. https://www.instagram.com/p/Q1/", "blog https://a-beispiel.de/eins | blog https://b-beispiel.de/zwei | instagram https://www.instagram.com/p/Q1/"],
];
const gleich = (n, a, b) => { if (a === b) ok++; else { bad++; console.log("✗ " + n + "\n  soll " + b + "\n  ist  " + a); } };
F.forEach(([t, soll]) => gleich(JSON.stringify(t), N.links(t).map(x => x.art + " " + x.url).join(" | "), soll));
gleich("ohne Links", N.ohneLinks("Linsensuppe https://a-beispiel.de/x 200 g Linsen"), "Linsensuppe 200 g Linsen");
gleich("Name", JSON.stringify(N.zeige(N.links("https://a-beispiel.de/rezepte/rote-linsen_suppe.html")[0])), JSON.stringify({ name: "a-beispiel.de", titel: "rote linsen suppe" }));
gleich("Name, kaputte Kodierung", N.zeige({ url: "https://a-beispiel.de/%E0%A4%A", art: "blog", name: "a" }).name, "a");
{ const t = Date.now(); N.links("a".repeat(60000)); N.links("a-".repeat(30000)); N.links("a.".repeat(30000)); N.links("https://" + "x)".repeat(20000)); gleich("lange Texte bleiben schnell", Date.now() - t < 1500, true); }
console.log(bad ? bad + " rot" : "Alles grün: " + ok); process.exit(bad ? 1 : 0);
