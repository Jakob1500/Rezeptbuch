// Schloss für Hintergrundprogramme (28.12.2026): Die Schutzregel der Seite gilt für sie nicht von selbst. Hier dürfen sie nur Dateien der App laden
// und haben keinen anderen Weg ins Netz. Foto, Ton und Text können so nicht hinaus, auch nicht durch einen Fehler in einer fremden Bibliothek.
(function () {
  "use strict"; var holen = self.fetch, hier = self.location.origin, ordner = self.location.pathname.replace(/[^\/]*$/, "");
  var gut = function (u) { try { var x = new URL(u && u.url || u, self.location.href); return x.origin === hier && x.pathname.indexOf(ordner) === 0 && !x.search; } catch (e) { return false; } };
  var fest = function (n, w) { for (var o = self; o; o = Object.getPrototypeOf(o)) if (Object.prototype.hasOwnProperty.call(o, n)) try { delete o[n]; } catch (e) { /* egal */ } try { Object.defineProperty(self, n, { value: w, writable: false, configurable: false }); } catch (e) { /* egal */ } };
  fest("fetch", function (u, o) { return gut(u) && (!o || (!o.body && /^(GET)?$/i.test(o.method || ""))) && !(u && u.method && u.method !== "GET") ? holen.call(self, u, o) : Promise.reject(new TypeError("Netz gesperrt")); });
  ["XMLHttpRequest", "WebSocket", "WebSocketStream", "EventSource", "WebTransport", "RTCPeerConnection", "Worker", "SharedWorker", "BroadcastChannel", "indexedDB", "caches"].forEach(function (n) { fest(n, undefined); });
  if (typeof self.importScripts === "function") { var laden = self.importScripts; fest("importScripts", function () { for (var i = 0; i < arguments.length; i++) if (!gut(arguments[i])) throw new TypeError("Netz gesperrt"); return laden.apply(self, arguments); }); }
})();
