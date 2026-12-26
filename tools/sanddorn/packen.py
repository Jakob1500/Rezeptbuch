# PNG mit Deckkraft -> links Farbe (auf Schwarz, vormultipliziert), rechts Deckkraft. Aufruf: packen.py <Quelle glob> <Zielordner> <Breite> <Höhe>
import sys, glob, os
from multiprocessing import Pool
from PIL import Image
q, z, b, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
def eins(a):
    i, f = a; m = Image.open(f).convert("RGBA").resize((b, h), 3); r = Image.new("RGB", (2*b, h)); s = Image.new("RGBA", (b, h), (0, 0, 0, 255)); s.alpha_composite(m); r.paste(s.convert("RGB"), (0, 0)); r.paste(m.split()[3].convert("RGB"), (b, 0)); r.save("%s/%04d.png" % (z, i))
if __name__ == "__main__":
    os.makedirs(z, exist_ok=True)
    with Pool(4) as p: p.map(eins, list(enumerate(sorted(glob.glob(q)))))
