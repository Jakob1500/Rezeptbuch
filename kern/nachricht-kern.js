/**
 * Nachricht-Kern (28.12.2026) – findet in eingefügtem Text (WhatsApp, Mail, Notiz) das, womit die Kombüse etwas anfangen kann. Nur Rechnen: kein Netz, keine Oberfläche.
 * lesen(text) → { art, link, linkArt, mehrere, text, grund }
 *   art      „paket“ (REZEPTBUCH… vom Kurzbefehl) · „geteilt“ (Kombüse-Link) · „rezept“ (Rezepttext) · „link“ · „nichts“
 *   link     bereinigt; bei „rezept“ die Quelle, wenn eine dabei war · linkArt „instagram“ | „share“ | „blog“
 *   mehrere  Zahl der brauchbaren Links · text  bei „rezept“ nur das Rezept, ohne Absender und Geplauder
 *   grund    bei „nichts“: leer | profil | story | shop | karte | video | startseite | anderes | kein-link
 * Vorrang: Paket, geteilter Link, ganzes Rezept (Mengen und Zubereitung), Link, dann erst halbes Rezept. Neben einem Link reichen Mengen allein nicht („bring 200 g Mehl mit“).
 */
(function (root) {
  "use strict";
  var UNSICHTBAR = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
  function putzen(t) { return String(t == null ? "" : t).slice(0, 300000).replace(UNSICHTBAR, "").replace(/\r\n?|\u2028|\u2029/g, "\n").replace(/[\u00A0\u2000-\u200A\u202F\u3000]/g, " ").replace(/[ \t]{20,}/g, " ").replace(/\n{9,}/g, "\n\n"); }
  // „[28.12.26, 14:03:11] Name: “ (iPhone) und „28.12.26, 14:03 - Name: “ (Android)
  var KOPF = /^[ \t]*(?:\[\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4},? \d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?\]|\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4},? \d{1,2}:\d{2}(?: ?[AP]M)? [-–]) ?(?:[^:\n]{1,60}: ?)?/i;

  // ---- Links finden
  var ENDUNG = "com|de|net|org|blog|at|ch|co\\.uk|io|eu|info|me|app|nl|fr|es|it|be|dk|se|pl|ly|recipes|kitchen|food|cooking";
  var ROH = new RegExp("https?:\\/\\/[^\\s<>\"„“”«»`|\\\\^]+|(^|[^\\p{L}\\p{N}@./_:=%-])((?:www\\.[^\\s<>\"„“”«»`|\\\\^/]+\\.[^\\s<>\"„“”«»`|\\\\^]+)|(?:[a-z0-9\\u00e4\\u00f6\\u00fc][a-z0-9\\u00e4\\u00f6\\u00fc-]*\\.){1,4}(?:" + ENDUNG + ")\\/[^\\s<>\"„“”«»`|\\\\^]+)", "giu");
  function kuerzen(u) { // Satzzeichen, Klammern, Emojis und ein direkt angeklebter zweiter Link gehören nicht dazu
    u = u.slice(0, 2000).replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u20E3][\s\S]*$/u, "");
    var zwei = u.slice(8).search(/[^=?&]https?:\/\//i); if (zwei >= 0) u = u.slice(0, zwei + 9);
    for (var alt = ""; alt !== u;) {
      alt = u; u = u.replace(/[.,;:!?…'’‘*~]+$/, "");
      [["(", ")"], ["[", "]"], ["{", "}"]].forEach(function (k) { if (u.slice(-1) === k[1] && u.split(k[1]).length > u.split(k[0]).length) u = u.slice(0, -1); });
    }
    return u;
  }
  function finden(t) {
    var out = [], m; ROH.lastIndex = 0;
    while ((m = ROH.exec(t))) {
      var roh = m[2] || m[0], start = m.index + (m[2] ? m[1].length : 0), u = kuerzen(roh);
      if (t[start - 1] === "_" && /_$/.test(u)) u = u.slice(0, -1); // _kursiv_ in WhatsApp
      if (u.length > 8) out.push({ roh: u, start: start, url: /^https?:/i.test(u) ? u : "https://" + u });
      ROH.lastIndex = start + Math.max(u.length, 4);
    }
    return out;
  }
  function zerlegen(u) {
    var m = /^https?:\/\/([^\/?#]*)([^?#]*)(\?[^#]*)?/i.exec(u); if (!m) return null;
    return { host: m[1].toLowerCase().replace(/^www\./, ""), pfad: m[2] || "/", frage: m[3] || "" };
  }
  function feld(frage, name) { var m = new RegExp("[?&]" + name + "=([^&]+)").exec(frage); if (!m) return ""; try { return decodeURIComponent(m[1]); } catch (e) { return ""; } }

  // ---- Links einordnen
  var VIDEO = /(^|\.)(youtube(-nocookie)?\.com|youtu\.be|tiktok\.com|vimeo\.com|twitch\.tv|netflix\.com|dailymotion\.com|fb\.watch|snapchat\.com|ardmediathek\.de|zdf\.de|joyn\.de|primevideo\.com|disneyplus\.com|clapper\.com|likee\.video|triller\.co)$/;
  var KARTE = /(^|\.)(goo\.gl|openstreetmap\.org|osm\.org|waze\.com|here\.com|what3words\.com|w3w\.co|komoot\.(de|com)|maps\.me)$/;
  var SHOP = /(^|\.)(amazon\.[a-z.]+|amzn\.(to|eu|com|asia)|a\.co|ebay\.[a-z.]+|kleinanzeigen\.de|ebay-kleinanzeigen\.de|etsy\.(com|me)|otto\.de|zalando\.[a-z.]+|ikea\.(com|de)|aliexpress\.[a-z.]+|temu\.com|shein\.[a-z.]+|vinted\.[a-z.]+|mediamarkt\.[a-z.]+|saturn\.de|paypal\.(com|me)|shopltk\.com|ltk\.app(\.link)?|liketk\.it|flaschenpost\.de|getir\.com|gorillas\.io|knuspr\.de|picnic\.app|hellofresh\.[a-z.]+|idealo\.de|westwing\.[a-z.]+|tchibo\.de)$/;
  var MARKT = /(^|\.)(rewe|edeka|lidl|aldi|aldi-sued|aldi-nord|kaufland|netto-online|penny|norma-online|dm|rossmann|mueller|globus|tegut|hit|alnatura|denns|billa|spar|migros|coop|hofer|interspar)\.[a-z.]{2,6}$/;
  var ANDERES = /(^|\.)(facebook\.com|fb\.(com|me)|threads\.(net|com)|twitter\.com|x\.com|t\.co|reddit\.com|redd\.it|pinterest\.[a-z.]+|pin\.it|linkedin\.com|whatsapp\.com|wa\.me|t\.me|telegram\.(me|org)|discord\.(gg|com)|signal\.(me|group)|zoom\.us|teams\.(microsoft|live)\.com|meet\.google\.com|(docs|drive|photos|calendar|mail|accounts)\.google\.com|photos\.app\.goo\.gl|forms\.gle|icloud\.com|dropbox\.com|wetransfer\.com|we\.tl|onedrive\.live\.com|1drv\.ms|spotify\.(com|link)|apple\.com|soundcloud\.com|deezer\.com|shazam\.com|linktr\.ee|beacons\.ai|linkin\.bio|taplink\.(cc|at)|campsite\.bio|stan\.store|komi\.io|patreon\.com|onlyfans\.com|gofundme\.com|doodle\.com|booking\.com|airbnb\.[a-z.]+|tripadvisor\.[a-z.]+|opentable\.[a-z.]+|lieferando\.de|bahn\.de|bahn\.com|dhl\.de|github\.com|play\.google\.com|cdninstagram\.com|fbcdn\.net)$/;
  var REZEPTWORT = /rezept|recipe|recette|ricett|receta|recept|koch|kueche|k%c3%bcche|küche|back|cook|bake|kitchen|food|lecker|essen|vegan|curry|suppe|salat|kuchen|pasta/i;
  var BALLAST = /^(utm_\w+|igsh|igshid|ig_\w+|img_index|fbclid|gclid|dclid|msclkid|yclid|ttclid|mc_cid|mc_eid|_ga|_gl|_hs\w+|mkt_tok|ck_subscriber_id|email|e-?mail|ref|ref_src|source|share|si|srsltid|epik)$/i;
  function putzeFrage(f) { var t = f.replace(/^\?/, "").split("&").filter(function (x) { return x && !BALLAST.test(x.split("=")[0]); }); return t.length ? "?" + t.join("&") : ""; }
  // → { art: „instagram“|„share“|„blog“, url } oder { art: "", grund }
  function einordnen(u, tiefe) {
    var z = zerlegen(u); if (!z) return { art: "", grund: "anderes" };
    var h = z.host.replace(/^m\./, ""), p = z.pfad, nein = function (g) { return { art: "", grund: g }; };
    // Weiterleitungen von Instagram, Facebook und Google auspacken
    var ziel = /^(l|lm)\.(instagram|facebook)\.com$/.test(h) ? feld(z.frage, "u") : /^google\.[a-z.]+$/.test(h) && p === "/url" ? feld(z.frage, "q") || feld(z.frage, "url") : "";
    if (ziel && !tiefe && /^https?:\/\//i.test(ziel)) return einordnen(kuerzen(putzen(ziel).split(/[\s<>"]/)[0]), 1);
    if (/^(instagram\.com|instagr\.am)$/.test(h)) {
      var b = /^\/(?:[\w.]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{4,40})(?![A-Za-z0-9_-])/i.exec(p);
      if (b && !/^\/(?:stories|explore|share)\//i.test(p) && !(b[1] !== "p" && b[2] === "audio")) return { art: "instagram", url: "https://www.instagram.com/" + b[1].toLowerCase().replace("reels", "reel") + "/" + b[2] + "/" };
      var s = /^\/share\/(?:(p|reel|tv)\/)?([A-Za-z0-9_-]{4,60})\/?$/i.exec(p);
      if (s && !/^(reel|profile|story|stories)$/i.test(s[2])) return { art: "share", url: "https://www.instagram.com/share/" + (s[1] ? s[1].toLowerCase() + "/" : "") + s[2] + "/" };
      return nein(/^\/(stories|s)\//i.test(p) ? "story" : /^\/(explore|direct|accounts|reels?)(\/|$)/i.test(p) || p.length < 2 ? "anderes" : "profil");
    }
    // Nur öffentliche Adressen: keine Anmeldedaten, Ports, IP-Adressen, Heimnetz oder nachgemachtes Instagram
    if (/@|:/.test(h) || !/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)*\.(\p{L}{2,}|xn--[a-z0-9-]+)$/u.test(h) || /\.(local|localhost|internal|intranet|lan|home|box|test|invalid|onion|arpa)$/.test(h) || /instagram|instagr\.am/.test(h) && !/(^|\.)cdninstagram\.com$/.test(h)) return nein("anderes");
    if (VIDEO.test(h)) return nein("video");
    if (/^maps\./.test(h) || /^google\.[a-z.]+$/.test(h) && /^\/maps/.test(p) || KARTE.test(h) && !/^photos\./.test(h)) return nein("karte");
    if (SHOP.test(h)) return nein("shop");
    if (ANDERES.test(h) || /^google\.[a-z.]+$/.test(h) || /(^|\.)(jakob1500\.github\.io)$/.test(h)) return nein("anderes");
    var rezeptPfad = /rezept|recipe|recette|ricett|receta|recept/i.test(p);
    if (!rezeptPfad && (MARKT.test(h) || /^(shop|store|markt)\./.test(h) || /\/(shop|store|produkte?|products?|warenkorb|cart|checkout|artikel-nr|dp)\//i.test(p + "/"))) return nein("shop");
    if (/\.(jpe?g|png|gif|webp|heic|svg|mp4|mov|mp3|m4a|zip|ics|vcf|docx?|xlsx?|apk|exe|dmg)$/i.test(p)) return nein("anderes");
    if (/^\/(impressum|datenschutz|kontakt|contact|about|ueber-mich|login|agb|privacy)\/?$/i.test(p)) return nein("anderes");
    var frage = putzeFrage(z.frage);
    if (p.replace(/^\/((de|en|nl|fr|it|es)(\/|$))?|\/+$/g, "") === "" && !/[?&](p|page_id|id|rezept|recipe)=\w/i.test(frage)) return nein("startseite");
    return { art: "blog", url: ("https://" + (/^https?:\/\/www\./i.test(u) ? "www." : "") + z.host + p + frage).slice(0, 1500), rezeptig: REZEPTWORT.test(h + p) };
  }
  function linkWaehlen(t) { // Instagram-Beitrag, dann share-Link, dann Blog (mit Rezeptwort in der Adresse zuerst)
    var alle = finden(t).map(function (f) { var e = einordnen(f.url); e.roh = f.roh; e.start = f.start; return e; }), gut = alle.filter(function (e) { return e.art; });
    var rang = function (e) { return e.art === "instagram" ? 0 : e.art === "share" ? 1 : e.rezeptig ? 2 : 3; };
    var verschieden = {}; gut.forEach(function (e) { verschieden[e.url] = 1; });
    var wahl = gut.slice().sort(function (a, b) { return rang(a) - rang(b) || a.start - b.start; })[0] || null, rangGrund = ["story", "profil", "video", "shop", "karte", "startseite", "anderes"];
    return { wahl: wahl, alle: alle, anzahl: Object.keys(verschieden).length, grund: rangGrund.filter(function (g) { return alle.some(function (e) { return e.grund === g; }); })[0] || "kein-link" };
  }

  // ---- Rezepttext erkennen
  var EINHEIT = "(?:kg|g|gr|gramm|mg|ml|cl|dl|l|liter|el|tl|essl(?:ö|oe)ffel|teel(?:ö|oe)ffel|msp|prisen?|p(?:ä|ae)ckchen|pck|pkg|packung|becher|dosen?|gl(?:a|ä)s(?:er)?|bund|zehen?|scheiben?|st(?:ü|ue)ck|stk|stangen?|handvoll|tassen?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|oz|ounces?|lbs?|cloves?|cans?|pinch|cuillères?|cucchiai(?:o|ni)?|cucharadas?|eetlepels?|theelepels?)";
  var ZAHL = "(?:\\d+(?:[.,\\/]\\d+)?(?:\\s*[-–]\\s*\\d+(?:[.,\\/]\\d+)?)?\\s*[½¼¾⅓⅔]?|[½¼¾⅓⅔])";
  var MENGE = new RegExp("^[^\\p{L}\\p{N}½¼¾⅓⅔]*(?:(?:ca\\.?|etwa|circa)\\s*)?" + ZAHL + "\\s*" + EINHEIT + "(?![\\p{L}\\p{N}])\\.?\\s*[\\p{L}(]", "iu");
  var STUECK = new RegExp("^[^\\p{L}\\p{N}½¼¾⅓⅔]*" + ZAHL + "\\s*x?\\s+(?!(?:uhr|personen?|portionen?|leuten?|minuten?|min|std|stunden?|tagen?|wochen?|mal|jahren?|euro|prozent|grad|km|people|servings?|minutes?|mins?|hours?|kinder|freunde|bilder|videos?|nachrichten|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)(?!\\p{L}))\\p{L}{2,}", "iu");
  var ZUT_KOPF = /^[^\p{L}\p{N}]*(?:(?:die |das )?(?:zutaten|zutatenliste|ingredients?|ingr[ée]dients?|ingredienti|ingredientes|ingredi[ëe]nten)(?!\p{L})|(?:du brauchst|ihr braucht|man braucht|you(?:'|’)?ll need|what you need)\s*:)/iu;
  var ZUB_KOPF = /^[^\p{L}\p{N}]*(?:zubereitung|anleitung|so geht(?:'|’)?s|schritte|vorgehen|method|instructions|directions|steps|bereiding(?:swijze)?|pr[ée]paration|preparaci[óo]n|preparazione|procedimento)(?!\p{L})/iu;
  var TUN = /(?<!\p{L})(?:(?:an|auf|ab|ein|unter|ver|zer|vor|durch|über|be|hin)?(?:kochen|k(?:ö|oe)cheln|braten|backen|schneiden|w(?:ü|ue)rfeln|hacken|r(?:ü|ue)hren|mischen|vermengen|p(?:ü|ue)rieren|sch(?:ä|ae)len|reiben|raspeln|kneten|heizen|schmecken|l(?:ö|oe)schen|gie(?:ß|ss)en|d(?:ü|ue)nsten|r(?:ö|oe)sten|garen|streuen|w(?:ü|ue)rzen|servieren|geben|legen|heben|ziehen lassen|ruhen lassen|schwitzen|gratinieren|marinieren|zugeben|dazugeben|hinzuf(?:ü|ue)gen)|chop|dice|stir|simmer|bake|boil|fry|saut[ée]|mix|whisk|preheat|season|serve|blend|drain|knead)(?!\p{L})/giu;
  var PLAUDERN = /(?<!\p{L})(?:schau(?:t| mal)?|guck(?:t| mal)?|kuck|hallo|hey|hi|moin|na du|servus|liebe gr(?:ü|ue)(?:ß|ss)e|lg|vlg|glg|bussi|kuss|k(?:ü|ue)sschen|schatz|mama|papa|oma|opa|ich|du|dir|dich|dein(?:e|en|er|em)?|wir|uns|ihr|euch|mir|mich|lass|lust|wollen|magst|danke|bitte|bis (?:sp(?:ä|ae)ter|dann|morgen|bald)|sag bescheid|heute abend|morgen|gestern|am (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende)|hier (?:ist|das|kommt|mal)|look|check this|you|we|let(?:'|’)?s|haha+|lol)(?!\p{L})/iu;
  function teile(z) { return z.replace(ZUT_KOPF, "").replace(/^\s*:/, "").split(/[,;:·•|]\s+|\s+[·•|]\s*|\.\s+/); }
  function mengen(z) { return teile(z).filter(function (x) { return MENGE.test(x) || STUECK.test(x); }).length; }
  function schritt(z) { return /^[^\p{L}\p{N}]*(?:\d{1,2}\s*[.):]|\d\uFE0F?\u20E3|schritt\s*\d|step\s*\d)\s*\p{L}[^\n]{12,}/iu.test(z); }
  function taten(z) { return (z.match(TUN) || []).length; }
  function sachlich(z) { return ZUT_KOPF.test(z) || ZUB_KOPF.test(z) || mengen(z) > 0 || schritt(z) || taten(z) > 0; }
  function bewerten(t) {
    var Z = t.split("\n"), w = { mengen: 0, taten: 0, schritte: 0, zut: false, zub: false };
    // Überschriften gelten auch mitten in der Zeile („Linsen-Curry · Zutaten: 250 g …“)
    Z.forEach(function (z) { w.mengen += mengen(z); w.taten += taten(z); if (schritt(z)) w.schritte++; z.split(/[·•|]|\.\s|:\s/).forEach(function (x) { if (ZUT_KOPF.test(x)) w.zut = true; if (ZUB_KOPF.test(x)) w.zub = true; }); });
    var tun = w.zub || w.schritte >= 2 || w.taten >= 2;
    w.ganz = tun && (w.mengen >= 3 || w.zut && (w.mengen >= 2 || w.zub)); w.halb = w.ganz || w.mengen >= 2 || w.zut || w.zub || w.schritte >= 2 || w.taten >= 2;
    return w;
  }
  // Nur das Rezept: Absender, Link und Geplauder davor und danach weg; im Rezept selbst bleibt jede Zeile
  function rezeptText(t, wahl) {
    var Z = t.split("\n"), nachricht = !!wahl || Z.some(function (z) { return KOPF.test(z); });
    if (!nachricht) return t.trim();
    Z = Z.map(function (z) { z = z.replace(KOPF, ""); if (!wahl || z.indexOf(wahl.roh) < 0) return z; return z.split(wahl.roh).map(function (r) { return r.replace(/(?<!\p{L})(?:quelle|rezept|original|link|hier|von|siehe)\s*:?\s*$/iu, "").trim(); }).filter(sachlich).join(" "); }); // im Satz mit dem Link nur, was zum Rezept gehört
    var a = Z.findIndex(sachlich), e = Z.length - 1; if (a < 0) return Z.join("\n").trim();
    while (e > a && (!Z[e].trim() || !sachlich(Z[e]) && PLAUDERN.test(Z[e]) || /^[^\p{L}\p{N}]*$/u.test(Z[e]))) e--;
    var kopf = Z.slice(0, a).filter(function (z) { return !z.trim() || !PLAUDERN.test(z) && /\p{L}/u.test(z); });
    // Geplauder und Titel in einer Zeile: „Hier das Rezept: Linsensuppe“
    if (!kopf.some(function (z) { return z.trim(); })) for (var i = a - 1; i >= 0; i--) { var m = /:\s*(\p{Lu}[^:!?]{2,60})$/u.exec(Z[i].trim()); if (m && !PLAUDERN.test(m[1])) { kopf = [m[1], ""]; break; } }
    return kopf.concat(Z.slice(a, e + 1)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function lesen(roh) {
    var t = putzen(roh), out = { art: "nichts", link: "", linkArt: "", mehrere: 0, text: "", grund: "" };
    if (!t.trim()) { out.grund = "leer"; return out; }
    if (/^\s*REZEPTBUCH\s*\n/i.test(t) || /#u=|%23u(=|%3D)/i.test(t) || /^\s*u=https?/.test(t)) { out.art = "paket"; return out; }
    if (/#z=[lwk]\.[A-Za-z0-9_-]+|\/t\/(?:index\.html)?#[lwk]\.[A-Za-z0-9_-]+|#[lwk]=[A-Za-z0-9_-]+/.test(t)) { out.art = "geteilt"; return out; }
    var L = linkWaehlen(t), ohne = L.alle.reduce(function (x, e) { return x.split(e.roh).join(" "); }, t).split("\n").map(function (z) { return z.replace(KOPF, ""); }).join("\n"), w = bewerten(ohne);
    if (L.wahl) { out.link = L.wahl.url; out.linkArt = L.wahl.art; out.mehrere = L.anzahl; }
    if (w.ganz || !L.wahl && w.halb) { out.art = "rezept"; out.text = rezeptText(t, L.wahl); return out; }
    if (L.wahl) { out.art = "link"; return out; }
    out.grund = L.grund; return out;
  }
  var api = { VERSION: "0.1.0", lesen: lesen, einordnen: einordnen };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.NachrichtKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
