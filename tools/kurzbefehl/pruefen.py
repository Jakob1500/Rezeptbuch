#!/usr/bin/env python3
"""Statische Prüfung einer Kurzbefehl-Datei (unsigniert): Variablen vor Gebrauch gesetzt, Ausgaben verweisen auf
frühere Aktionen, Wenn/Ende-Paare vollständig, nur Aktionen aus dem erprobten Bestand."""
import ctypes, ctypes.util, plistlib, sys
ERPROBT = {"gettext", "setvariable", "text.match", "conditional", "url.expand", "getitemfromlist", "url", "downloadurl",
           "setclipboard", "notification", "getlastvideo", "date", "gettimebetweendates", "encodemedia", "deletephotos", "count"}
# neu am 14.12.2026 (Blogweg), Feldnamen nach bestem Wissen – erst nach dem Test am iPhone zu ERPROBT verschieben
# 15.12.2026: am Mac im „Kombuese Blogtest“ erprobt (Ersetzen, Teilen, Kodieren, .txt-Umbenennen liefern Quelltext)
ERPROBT |= {"text.replace", "text.split", "urlencode", "setitemname"}
NEU = {"getclipboard", "choosefrommenu"}
d = plistlib.load(open(sys.argv[1], "rb")); A = d["WFWorkflowActions"]
gesetzt, uuids, offen, fehler, hinweise = set(), {}, [], [], []
def walk(x, i):
    if isinstance(x, dict):
        if x.get("Type") == "Variable" and "VariableName" in x and x["VariableName"] not in gesetzt:
            fehler.append(f"{i}: Variable „{x['VariableName']}“ vor dem Setzen benutzt")
        if x.get("Type") == "ActionOutput" and x.get("OutputUUID") not in uuids:
            fehler.append(f"{i}: Ausgabe {x.get('OutputName')} verweist auf keine frühere Aktion")
        for v in x.values(): walk(v, i)
    elif isinstance(x, list):
        for v in x: walk(v, i)
for i, a in enumerate(A):
    k = a["WFWorkflowActionIdentifier"].replace("is.workflow.actions.", ""); p = a["WFWorkflowActionParameters"]
    if k in NEU: hinweise.append(f"{i}: {k} – am iPhone bestätigen")
    elif k not in ERPROBT and not k.startswith("com.apple.ShortcutsActions.TranscribeAudio"): fehler.append(f"{i}: Aktion {k} nicht erprobt")
    walk({kk: vv for kk, vv in p.items() if kk != "UUID"}, i)
    if k in ("conditional", "choosefrommenu"):
        g, m = p["GroupingIdentifier"], p["WFControlFlowMode"]
        if m == 0: offen.append(g)
        elif m == 1:
            if not offen or offen[-1] != g: fehler.append(f"{i}: Sonst passt nicht zum offenen Wenn")
        elif m == 2:
            if not offen or offen[-1] != g: fehler.append(f"{i}: Ende passt nicht zum offenen Wenn")
            else: offen.pop()
    if k == "setvariable": gesetzt.add(p["WFVariableName"])
    if "UUID" in p: uuids[p["UUID"]] = i
# Echte ICU (die Regex-Maschine des iPhones) übersetzt jedes Muster, wenn sie auf dem Rechner liegt
lib = ctypes.util.find_library("icui18n"); icu = None
if lib:
    v = lib.split(".so.")[-1].split(".")[0]; icu = getattr(ctypes.CDLL(lib), "uregex_open_" + v, None)
for i, a in enumerate(A):
    for feld in ("WFMatchTextPattern", "WFReplaceTextFind"):
        m = a["WFWorkflowActionParameters"].get(feld)
        if not icu or not isinstance(m, str): continue
        icu.restype = ctypes.c_void_p; roh = m.encode("utf-16-le"); st = ctypes.c_int(0); icu(ctypes.create_string_buffer(roh + b"\0\0"), len(roh) // 2, 2, None, ctypes.byref(st))
        if st.value > 0: fehler.append(f"{i}: Muster gilt nicht in ICU (Fehler {st.value}): {m[:120]}")
if "naechste" in sys.argv[1] and d.get("WFWorkflowName") != "In die Kombüse": fehler.append("WFWorkflowName fehlt oder passt nicht zum Namen in der App")
if not icu: print("   (ICU nicht gefunden, Muster nur mit JavaScript geprüft)")
if offen: fehler.append(f"{len(offen)} Wenn-Blöcke nicht geschlossen")
print(f"{sys.argv[1]}: {len(A)} Aktionen, {len(fehler)} Fehler, {len(hinweise)} neue Aktionen"); [print("  ", f) for f in fehler]; [print("   (neu)", h) for h in hinweise]
sys.exit(1 if fehler else 0)
