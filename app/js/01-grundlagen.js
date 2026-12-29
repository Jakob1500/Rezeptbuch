(function () {
  "use strict";
  var K = window.RezeptKern, V = window.VorratKern, KA = window.KochabzugKern, VBK = window.VorbereitungKern, NW = NAEHRWERTE, ZENTRAL = (typeof GELERNT_ZENTRAL === "object" && GELERNT_ZENTRAL) || {};
  // Jede Auswertung nutzt die zentral geprüften Regeln und das auf diesem Gerät Gelernte
  function A(input) { return K.analyse(input, { lernen: [ZENTRAL, S.lernen] }); }
  V.mitProfil(function () { V.personen(haushaltPortionen()); return [ZENTRAL, S.lernen]; });
  // Nährwert-Zuordnungen: zentral geprüfte zuerst, eigene Angaben dieses Geräts gehen vor
  function Z() { return Object.assign({}, ZENTRAL.naehrwerte || {}, S.zuord); }
  var APP_VERSION = "0.20.116";
  // Testprotokoll (nur Test-App, Jakob 15.12.2026): jeder Import wird mit Rohdaten und Ergebnis gespeichert,
  // damit Claude jeden Fall 1:1 nachspielen kann. Bleibt auf dem Gerät, bis es exportiert wird.
  var TESTPROTOKOLL = false;
  var BLS_HINWEIS = "Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS), Version 4.0, Karlsruhe, DOI 10.25826/Data20251217-134202-0, Lizenz CC BY 4.0 (creativecommons.org/licenses/by/4.0). Werte unverändert übernommen; Stück- und Löffelgewichte sind eigene Richtwerte der App. Berechnet, ohne Gewähr.";

