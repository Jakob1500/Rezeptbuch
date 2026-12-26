# MP4 -> Bilderstrom für die App: 4 Byte Kopflänge, Kopf (JSON: Codec, Beschreibung, Größen, Schlüsselbilder), dann die Bilder hintereinander. Aufruf: strom.py <in.mp4> <aus.bin> <Codec>
import sys, json, struct, base64, subprocess
d = open(sys.argv[1], "rb").read(); z = [l.split(",") for l in subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "packet=pos,size,flags", "-of", "csv=p=0", sys.argv[1]], text=True).split()]
g, k = [int(a[0]) for a in z], [n for n, a in enumerate(z) if "K" in a[2]]; assert 198 in k and len(g) == 408
w, h = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", sys.argv[1]], text=True).strip().split(",")[:2])
kopf = {"codec": sys.argv[3], "w": w, "h": h, "fps": 30, "wind": 198, "g": g, "k": k}
i = d.find(b"avcC")
if sys.argv[3].startswith("avc1"): kopf["b"] = base64.b64encode(d[i+4:i-4+struct.unpack(">I", d[i-4:i])[0]]).decode()
j = json.dumps(kopf, separators=(",", ":")).encode(); open(sys.argv[2], "wb").write(struct.pack(">I", len(j))+j+b"".join(d[int(a[1]):int(a[1])+int(a[0])] for a in z)); print(kopf["codec"], w, h, k, len(j))
