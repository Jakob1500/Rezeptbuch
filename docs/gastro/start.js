// Startseite vor dem Öffnen: Code eingeben, einmal je Gerät
(async function () {
  "use strict";
  const B = new URL(document.documentElement.dataset.basis, location.href.replace(/[?#].*$/, "")).href, $ = s => document.querySelector(s), melde = t => { $("#m").textContent = t; };
  if (!("serviceWorker" in navigator) || !crypto.subtle) { melde("Bitte öffne die Seite in Safari oder Chrome."); return; }
  const bereit = navigator.serviceWorker.register(B + "sw.js", { scope: B }).then(() => navigator.serviceWorker.ready);
  if (await Schloss.aktuell()) { await bereit; if (!sessionStorage.gastroNeu) { sessionStorage.gastroNeu = 1; location.reload(); return; } }
  async function los(code) {
    $("button").disabled = true; melde("Wird geöffnet …");
    try { await bereit; await Schloss.oeffnen(B, code); if (/^#code-/.test(location.hash)) history.replaceState(null, "", location.pathname); sessionStorage.gastroNeu = 1; location.reload(); }
    catch (e) { $("button").disabled = false; melde(e.message === "code" ? "Der Code stimmt nicht." : "Das hat nicht geklappt. Hast du Internet?"); }
  }
  $("form").addEventListener("submit", ev => { ev.preventDefault(); if ($("input").value.trim()) los($("input").value); });
  const m = /^#code-([\w-]+)$/.exec(location.hash); if (m) los(m[1]);
})();
