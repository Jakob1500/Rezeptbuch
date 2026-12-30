/* Kombüse: Links in einer kopierten Nachricht finden und einordnen. Reines Rechnen, kein Netz. Weiter geht nur der bereinigte Link, nie die Nachricht. */
(function (root) {
  "use strict";
  var WEG = /^(?:utm_\w+|fbclid|gclid|dclid|msclkid|igsh|igshid|mc_cid|mc_eid|si|_branch_match_id|_gl|_ga|ref|ref_src|share_id|spm|srsltid)$/i;
  // Netze, die ihre Texte nicht als Seite herausgeben
  var NETZ = [["tiktok", "TikTok"], ["youtube", "YouTube"], ["youtu", "YouTube"], ["pinterest", "Pinterest"], ["pin", "Pinterest"], ["facebook", "Facebook"], ["fb", "Facebook"], ["threads", "Threads"], ["twitter", "X"], ["x", "X"], ["snapchat", "Snapchat"]];
  var FREMD = /(?:^|\.)(?:amazon|amzn|ebay|etsy|paypal|wa|whatsapp|zoom|telegram|t|spotify|netflix|doctolib|bahn|dhl|linktr|beacons|taplink|campsite|linkin|later|stan|apple|maps|google|goo|dropbox|icloud|wetransfer|signal|teams|microsoft|kleinanzeigen|vinted|steadyhq|patreon)\.[a-z.]{2,8}$/i;
  var DATEI = /\.(?:jpe?g|png|gif|webp|heic|svg|mp4|mov|mp3|m4a|pdf|zip|docx?|xlsx?|pptx?|ics|vcf|apk|shortcut)$/i;
  var ENDUNG = "com|de|net|org|blog|at|ch|co\\.uk|uk|io|eu|info|me|app|nl|fr|it|es|pl|kitchen|recipes|food|se|dk|be|pt|com\\.tr|ca|com\\.au|us|tv|berlin|hamburg|vegan";
  var RE = new RegExp("(^|[^\\p{L}\\p{N}@./_-])((?:https?:\\/\\/|www\\.)[^\\s<>\"„“”»«]+|(?:[a-z0-9][a-z0-9-]{1,60}\\.){1,3}(?:" + ENDUNG + ")\\/[^\\s<>\"„“”»«]+)", "giu");
  function putzen(u) { // Satzzeichen am Ende gehören zum Satz; eine schließende Klammer nur, wenn keine offene im Link steht
    u = u.replace(/[\u200b-\u200f\u2060\ufeff]/g, "");
    for (;;) { var v = u.replace(/[.,;:!?'’‘…*_~|\]}]+$/, ""); if (/\)$/.test(v) && v.split("(").length < v.split(")").length) v = v.slice(0, -1); if (v === u) return u; u = v; }
  }
  function lesen(roh) {
    var u; try { u = new URL(/^https?:\/\//i.test(roh) ? roh : "https://" + roh); } catch (x) { return null; }
    var h = u.hostname.replace(/^www\./, "").toLowerCase();
    if (/^(?:l\.instagram|lm?\.facebook)\.com$/.test(h) && u.searchParams.get("u") || h === "google.com" && u.pathname === "/url" && (u.searchParams.get("q") || u.searchParams.get("url"))) { // Umleitungen auspacken
      var z = u.searchParams.get("u") || u.searchParams.get("q") || u.searchParams.get("url"); return /^https?:\/\//i.test(z) && !/^https?:\/\/(?:l\.instagram|lm?\.facebook|(?:www\.)?google)\.com/i.test(z) ? lesen(z) : null;
    }
    if (!/\.[a-z]{2,}$/.test(h) || /\.(?:local|internal|lan|home|onion)$/.test(h) || u.username || u.password || u.port) return null; // nur öffentliche Seiten
    Array.from(u.searchParams.keys()).forEach(function (k) { if (WEG.test(k)) u.searchParams.delete(k); }); u.hash = "";
    var ig = /^(?:m\.)?instagram\.com$|^instagr\.am$/.test(h);
    if (ig) {
      var s = u.pathname.match(/^\/share\/(?:(?:p|reel)\/)?[\w-]+/), m = !s && u.pathname.match(/^\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/);
      if (m) return { url: "https://www.instagram.com/" + m[1] + "/" + m[2] + "/", art: "instagram", name: "Instagram" };
      if (s) return { url: "https://www.instagram.com" + s[0] + "/", art: "instagram", name: "Instagram" };
      return { url: u.href, art: "profil", name: "Instagram" };
    }
    var teile = h.split("."), haupt = teile[teile.length - (teile.length > 2 && /^(?:co|com)$/.test(teile[teile.length - 2]) ? 3 : 2)], netz = NETZ.filter(function (n) { return n[0] === haupt; })[0];
    if (netz) return { url: u.href, art: "netz", name: netz[1] };
    if (FREMD.test(h) || DATEI.test(u.pathname) || /^(?:mail|login|account|konto|shop|store|calendar|docs|drive|meet|maps)\./.test(h)) return { url: u.href, art: "fremd", name: h };
    if (u.pathname.replace(/\/+$/, "") === "" && !u.search) return { url: u.href, art: "start", name: h };
    return { url: u.href, art: "blog", name: h };
  }
  /** Alle Links einer Nachricht, ohne Doppelte, in der Reihenfolge des Textes. art: instagram | blog | start | profil | netz | fremd */
  function links(text) {
    var da = {}, l = [];
    String(text || "").slice(0, 60000).replace(RE, function (a, vor, r) { if (l.length >= 60) return a; var x = lesen(putzen(r)); if (x && !da[x.url]) { da[x.url] = 1; l.push(x); } return a; });
    return l;
  }
  function ohneLinks(text) { return String(text || "").replace(RE, "$1 ").replace(/[ \t]+/g, " ").trim(); }
  /** Kurzer Name für die Auswahl: „blog.de, linsen suppe“ */
  function zeige(l) { var t = ""; try { t = decodeURIComponent(new URL(l.url).pathname); } catch (x) { /* kaputte Kodierung */ } t = l.art === "instagram" ? "" : (t.split("/").filter(function (x) { return /[a-zäöüß]{3}/i.test(x); }).pop() || "").replace(/\.\w{2,5}$/, "").replace(/[-_+]+/g, " ").trim(); return { name: l.name, titel: t.slice(0, 80) }; }
  var api = { links: links, ohneLinks: ohneLinks, zeige: zeige };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NachrichtKern = api;
})(typeof window !== "undefined" ? window : globalThis);
