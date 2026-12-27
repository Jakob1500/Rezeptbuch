# Sanddorn der Willkommensseite

Eigenes Modell, gerechnet mit Blender (Paket `bpy`, 5.3.1, Python 3.13). Wachsen: 0 bis 6,6 s, danach 7 s Wind, die sich endlos wiederholen lassen.

1. Bilder rechnen (rund 35 Minuten auf 4 Kernen): `python sanddorn.py voll/v 720 1128 20 <0/30, 1/30 … 407/30 mit Komma> film`
2. Packen (links Farbe, rechts Deckkraft): `python packen.py 'voll/v*.png' pk 720 1128`
3. H.264 ohne B-Bilder: `ffmpeg -framerate 30 -i pk/%04d.png -c:v libx264 -profile:v high -level 4.0 -preset slow -crf 25 -g 66 -force_key_frames 6.6 -bf 0 -pix_fmt yuv420p a.mp4`; Schlüsselbild bei Bild 198 (6,6 s) ist nötig
4. `python strom.py a.mp4 ../../app/video/sanddorn-3.bin avc1.640028` (für den Test dasselbe klein in VP9, der Prüf-Browser kann kein H.264)

Bei einem neuen Film den Dateinamen hochzählen (Zwischenspeicher) und die Adresse in `dornStrom()` in `app/js/16b-willkommen.js` anpassen. Kein `<video>`: iOS startet unsichtbare Videos nicht, im Stromsparmodus gar keins.

Nichts gleitet durcheinander: Beeren suchen sich beim Aufbau freie Plätze, jedes Blatt liegt in einer eigenen Ebene hinter Beeren und Zweig (die Kamera sieht ohne Fluchtpunkt). Nachmessen: `python sanddorn.py x 720 1128 20 0 messen` muss `EINDRINGEN 0` melden.
