# Sanddorn der Willkommensseite

Eigenes Modell, gerechnet mit Blender (Paket `bpy`, 5.3.1, Python 3.13). Wachsen: 0 bis 6,6 s, danach 7 s Wind, die sich endlos wiederholen lassen.

1. Bilder rechnen (rund 35 Minuten auf 4 Kernen): `python sanddorn.py voll/v 720 1128 20 <0/30, 1/30 … 407/30 mit Komma> film`
2. Packen (links Farbe, rechts Deckkraft): `python packen.py 'voll/v*.png' pk 720 1128`
3. Video: `ffmpeg -framerate 30 -i pk/%04d.png -c:v libx264 … app/video/sanddorn-1.mp4`; Schlüsselbild bei Bild 198 (6,6 s) ist nötig
4. Standbild `app/video/sanddorn-1.webp` aus Bild 198

Bei einem neuen Film den Dateinamen hochzählen (Zwischenspeicher) und `DORN_FILM`, `DORN_BILD` in `app/js/16b-willkommen.js` anpassen. Abgespielt wird er auf einer Leinwand, siehe dort.
