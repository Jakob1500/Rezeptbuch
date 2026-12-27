  // ------------------------------------------------------------------ Speicher (IndexedDB, Rückfall: Arbeitsspeicher)
  var DB = null, MEM = {};
  function dbOpen() {
    return new Promise(function (res) {
      try {
        var rq = indexedDB.open("rezeptbuch", 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore("kv"); };
        rq.onsuccess = function () { DB = rq.result; res(); };
        rq.onerror = function () { res(); };
      } catch (e) { res(); }
    });
  }
  // Klappt das Lesen dreimal nicht, gilt der Bereich als unlesbar: Er wird dann nie überschrieben, sonst löschte der nächste Tipp alles Gespeicherte (27.12.2026)
  var UNLESBAR = {};
  function dbGet(k, mal) {
    return new Promise(function (res) {
      if (!DB) return res(MEM[k]);
      var fehler = function () { if ((mal || 1) < 3) setTimeout(function () { dbGet(k, (mal || 1) + 1).then(res); }, 150); else { UNLESBAR[k] = 1; res(MEM[k]); } };
      try { var rq = DB.transaction("kv").objectStore("kv").get(k); rq.onsuccess = function () { res(rq.result); }; rq.onerror = fehler; }
      catch (e) { fehler(); }
    });
  }
  var pending = {}, timer = null;
  function save(k) {
    pending[k] = 1; planTermine.l = null;
    if (k !== "meta") { S.meta.lastChange = Date.now(); pending.meta = 1; }
    clearTimeout(timer);
    timer = setTimeout(sofortSpeichern, 250);
  }
  // Voller Speicher bricht den Vorgang erst nach dem Aufruf ab: offen lassen, beim nächsten Mal wieder versuchen und es sagen
  function nichtGespeichert(key) { pending[key] = 1; if (UI.speicherVoll) return; UI.speicherVoll = true; toast("Speicher voll: Das ist noch nicht gesichert. Mach Platz auf dem Gerät und öffne die App neu"); }
  function sofortSpeichern() {
    clearTimeout(timer);
    Object.keys(pending).forEach(function (key) {
      MEM[key] = S[key];
      if (DB && !UNLESBAR[key]) try { var t = DB.transaction("kv", "readwrite"); t.onabort = function () { nichtGespeichert(key); }; t.oncomplete = function () { UI.speicherVoll = false; }; t.objectStore("kv").put(JSON.parse(JSON.stringify(S[key])), key); } catch (e) { /* bleibt im Arbeitsspeicher */ }
    });
    pending = {};
  }
  // App wird verlassen oder in den Hintergrund geschickt: sofort speichern (nichts geht verloren)
  document.addEventListener("visibilitychange", function () { if (document.hidden) sofortSpeichern(); });
  window.addEventListener("pagehide", sofortSpeichern);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }

