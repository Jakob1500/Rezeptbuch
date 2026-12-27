# Sanddorn in Blender (Cycles): wächst und weht. Aufruf: sanddorn.py <Ziel> <Breite> <Höhe> <Proben> <Sekunden, durch Komma> [dunkel]
import bpy, math, random, sys
from mathutils import Vector, Matrix, Quaternion
ziel, B, H, proben = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); zeiten = [float(x) for x in sys.argv[5].split(",")]
random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = proben; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.render.resolution_x, sc.render.resolution_y = B, H
sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.use_persistent_data = True
def srgb(h): return tuple(((int(h[i:i+2], 16)/255+0.055)/1.055)**2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16)/3294 for i in (0, 2, 4)) + (1,)
def stoff(name, farbe, zufall=False, stufen=((0, .5), (.42, .78), (.7, 1), (1, 1.12)), glanz=0, kante=.0, tief=.55, ansatz=False):
    # gemalt: Farbfläche mit weichen Tonstufen nach Lichtrichtung, ohne Spiegelung und Schlagschatten
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; N = T.nodes; N.clear(); L_ = T.links.new
    aus = N.new("ShaderNodeOutputMaterial"); em = N.new("ShaderNodeEmission"); L_(em.outputs[0], aus.inputs[0]); geo = N.new("ShaderNodeNewGeometry")
    if zufall: q = N.new("ShaderNodeObjectInfo").outputs["Color"]
    else: r = N.new("ShaderNodeRGB"); r.outputs[0].default_value = srgb(farbe); q = r.outputs[0]
    d = N.new("ShaderNodeVectorMath"); d.operation = "DOT_PRODUCT"; d.inputs[1].default_value = Vector((-.5, -.62, .62)).normalized(); L_(geo.outputs["Normal"], d.inputs[0])
    mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; L_(d.outputs["Value"], mr.inputs[0]); ra = N.new("ShaderNodeValToRGB"); ra.color_ramp.interpolation = "EASE"; e = ra.color_ramp.elements
    while len(e) < len(stufen): e.new(.5)
    for k, (p, w) in enumerate(stufen): e[k].position = p; w = min(w, 1.0); e[k].color = (w, w*(.55+.45*w), w*(.6+.4*w), 1)  # Schatten etwas wärmer
    L_(mr.outputs[0], ra.inputs[0]); mu = N.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = 1; L_(q, mu.inputs[6]); L_(ra.outputs[0], mu.inputs[7]); farb = mu.outputs[2]
    if ansatz: # am Zweig dunkler, zur Spitze hell
        tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); L_(tc.outputs["Object"], sx.inputs[0]); a3 = N.new("ShaderNodeMapRange"); a3.interpolation_type = "SMOOTHSTEP"; a3.inputs[1].default_value = 0; a3.inputs[2].default_value = .55; a3.inputs[3].default_value = .6; L_(sx.outputs[0], a3.inputs[0]); m4 = N.new("ShaderNodeMix"); m4.data_type = "RGBA"; m4.blend_type = "MULTIPLY"; m4.inputs[0].default_value = 1; L_(farb, m4.inputs[6]); L_(a3.outputs[0], m4.inputs[7]); L_(m4.outputs[2], em.inputs[0]); return m
    ao = N.new("ShaderNodeAmbientOcclusion"); ao.samples = 8; ao.inputs["Distance"].default_value = .55; a2 = N.new("ShaderNodeMapRange"); a2.inputs[3].default_value = 1-tief; a2.inputs[1].default_value = .1; a2.inputs[2].default_value = .85; L_(ao.outputs["AO"], a2.inputs[0]); m3 = N.new("ShaderNodeMix"); m3.data_type = "RGBA"; m3.blend_type = "MULTIPLY"; m3.inputs[0].default_value = 1; L_(farb, m3.inputs[6]); L_(a2.outputs[0], m3.inputs[7]); farb = m3.outputs[2]
    if glanz: # ein einziger matter Lichtfleck
        g = N.new("ShaderNodeVectorMath"); g.operation = "DOT_PRODUCT"; g.inputs[1].default_value = Vector((-.42, -.74, .53)).normalized(); L_(geo.outputs["Normal"], g.inputs[0]); gr = N.new("ShaderNodeMapRange"); gr.interpolation_type = "SMOOTHSTEP"; gr.inputs[1].default_value = .86; gr.inputs[2].default_value = 1; gr.inputs[4].default_value = glanz; L_(g.outputs["Value"], gr.inputs[0]); mh = N.new("ShaderNodeMix"); mh.data_type = "RGBA"; L_(gr.outputs[0], mh.inputs[0]); L_(farb, mh.inputs[6]); mh.inputs[7].default_value = srgb("FFE0B0"); farb = mh.outputs[2]
    L_(farb, em.inputs[0]); return m
rinde, blattoben, beerenstoff, punkt = stoff("Rinde", "7A5238", tief=.4), stoff("Blatt", "5E7F52", True, ((0, .52), (.4, .72), (.62, 1), (1, 1)), ansatz=True), stoff("Beere", "F07A14", True, ((0, .62), (.36, .8), (.62, 1), (1, 1)), glanz=.16, tief=.5), stoff("Punkt", "4A250C", tief=0)
rippe = stoff("Rippe", "A9BD93", ansatz=True)
def netz(name, v, f, mat, glatt=True):
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], f); m.materials.append(mat)
    if glatt:
        for q in m.polygons: q.use_smooth = True
    return m
def blattnetz(k): # schmal, längs gefaltet, leicht gebogen; Länge 1 entlang X
    v, f, n, q = [], [], 18, 6
    for i in range(n+1):
        x = i/n; b = .095*(math.sin(math.pi*x**.8)**.8 if 0 < x < 1 else 0)+.004
        for j in range(q+1):
            y = (j/q*2-1); v.append((x, y*b, abs(y)*b*.45 - k*x*x*.35 + .012*math.sin(x*9)*y))
    for i in range(n):
        for j in range(q): a = i*(q+1)+j; f.append((a, a+1, a+q+2, a+q+1))
    m = netz("Blatt%d" % (k*10), v, f, blattoben)
    # Mittelrippe als schmale helle Linie
    r = len(m.vertices); vv, ff = list(v), list(f)
    for i in range(n+1): x = i/n; b = .0075*(1-x*.8); z = -k*x*x*.35+.004; vv += [(x, -b, z+.002), (x, b, z+.002), (x, -b, z-.012), (x, b, z-.012)]
    for i in range(n): a = r+i*4; ff += [(a, a+1, a+5, a+4), (a+2, a+6, a+7, a+3)]
    m2 = netz(m.name+"r", vv, ff, blattoben); m2.materials.append(rippe)
    for p in m2.polygons: p.material_index = 1 if p.index >= len(f) else 0
    return m2
BL = [blattnetz(k) for k in (.15, .45, .8)]
def kugel():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1); o = bpy.context.object; m = o.data; m.materials.append(beerenstoff); m.materials.append(punkt)
    for v in m.vertices:
        v.co.z *= 1.16
        if v.co.z > 1.05: v.co.z -= (v.co.z-1.05)*1.3
    for p in m.polygons: p.use_smooth = True; p.material_index = 1 if p.center.z > 1.02 and math.hypot(p.center.x, p.center.y) < .16 else 0
    bpy.data.objects.remove(o); return m
KU = kugel()
# --- Pflanze: Haupttrieb und drei Seitentriebe, Anteil f = Stelle am Trieb (0 unten, 1 Spitze)
L = 10.6
def haupt(f): x = f*L; return Vector((-2.75+3.9*f+.8*math.sin(f*3.0)+.1*math.sin(f*17), .3*math.sin(f*5), -6.6+10.3*f+.25*math.sin(f*3.1)+.05*math.sin(f*23)))
NEBEN = [(.46, Vector((1.9, -.5, 1.75))), (.6, Vector((-1.55, -.35, 1.9))), (.74, Vector((1.15, .3, 1.55)))]
weich = lambda x: (lambda y: y*y*(3-2*y))(max(0, min(1, x)))
D = 4.6; T0 = .1
spitze = lambda t: T0+(1-T0)*(1-(1-max(0, min(1, t/D)))**2.1)
knospe = lambda f: f if f < .25 else .25+(f-.25)*.62
stelle = lambda f, T: T if T <= knospe(f) else knospe(f)+(T-knospe(f))*(f-knospe(f))/(1-knospe(f))
def wann(T):
    t = 0
    while t < D and spitze(t) < T: t += .02
    return t
K0 = 2*math.pi/7 # alles im Wind hat eine Dauer von 7 s, damit er endlos läuft
def boe(t): b = max(0, math.sin(t*K0-.9)); return b*b*.8
def wind(t): b = boe(t); return .035*math.sin(t*K0*2)+.13*b+.03*b*math.sin(t*K0*7)+.012*math.sin(t*K0*3+1)
def bieg(p, f, t):
    j = 1-weich(t/6.6); w = ((wind(t-f*.28)*(.35+.65*(1-j)))+.05*j*math.sin(t*2.1)+.13*j)*f*f*1.3; F = haupt(0)
    return F+Matrix.Rotation(w, 3, "Y") @ (p-F), w
teile = []; objekte = []
def neu(m, art, **k): o = bpy.data.objects.new(art, m); sc.collection.objects.link(o); k.update(o=o, art=art, z=random.random()); teile.append(k); return o
def quer(d): a = Vector((d.z, d.z, -d.x-d.y)).normalized(); return a, d.cross(a).normalized() # nicht orthogonal(): das springt, sobald sich der Trieb über 45 Grad neigt, und mit ihm Beeren und Blätter
GOLD = 2.39996
for tr in range(-1, 3): # Blätter und Beeren je Trieb
    n = 40 if tr < 0 else 15
    for i in range(n):
        f = (.2+.79*i/(n-1)) if tr < 0 else (.18+.82*i/(n-1)); neu(random.choice(BL), "blatt", tr=tr, f=f, w=i*GOLD+random.uniform(-.3, .3), l=random.uniform(1.5, 2.15)*(1-.35*max(0, f-.6))*(1 if tr < 0 else .78), kipp=random.uniform(.55, .95) if i < n-1 else .1)
def nebenpunkt(k, f, t, T):
    f0, v = NEBEN[k]; u = stelle(f0, T); a, w = bieg(haupt(u), u, t); d = Matrix.Rotation(w*1.5+.5*f*wind(t-.35), 3, "Y") @ v; q = Vector((0, 0, 1)); return a+d*f+Vector((0, 0, .3*f*f)), w
def gang(tr, t):
    T = spitze(t)
    if tr < 0: return T, (lambda f: bieg(haupt(f), f, t)[0]), wann(knospe(.3)), None
    T2 = weich((t-NW[tr])/2.2); return T2, (lambda f: nebenpunkt(tr, f, t, T)[0]), NW[tr], None
NW = [wann(knospe(f0))+.25 for f0, _ in NEBEN]
# Triebe als Kurven mit Dicke
KUR = []
for tr in range(-1, 3):
    c = bpy.data.curves.new("Trieb", "CURVE"); c.dimensions = "3D"; c.bevel_depth = 1; c.bevel_resolution = 5; c.use_fill_caps = True; s = c.splines.new("POLY"); s.points.add(47); s.use_smooth = True; c.materials.append(rinde); o = bpy.data.objects.new("Trieb", c); sc.collection.objects.link(o); KUR.append((tr, s, o))
dornm = netz("Dorn", [(0, .035, 0), (0, -.02, .03), (0, -.02, -.03), (.62, 0, 0)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], rinde)
for i in range(6): neu(dornm, "dorn", tr=-1, f=.36+.1*i, w=i*2.1, l=random.uniform(.8, 1.2), kipp=1.05)
misch = lambda a, b, x: tuple(p+(q-p)*x for p, q in zip(a, b))
GRUEN, GELB, ORA, ORA2 = srgb("8FA04E"), srgb("F0AE32"), srgb("F27A10"), srgb("E4600A"); BA, BB = srgb("4F7F52"), srgb("8DB07C")
def beerenort(k, t, gg=None):
    G, P, _, _ = gang(k["tr"], t); f = k["f"]
    if k["tr"] < 0: start = wann_(f); s = stelle(f, G)
    else: start = NW[k["tr"]]+.2+1.1*f; s = min(f, G)
    x = (t-start-.6)/1.8
    if x <= 0: return None
    a = P(s); d = (P(min(1, s+.015))-P(max(0, s-.015))).normalized(); u, v = quer(d); q = u*math.cos(k["w"])+v*math.sin(k["w"]); g = weich(x)
    return a+q*(.07+k["ab"]*g)-Vector((0, 0, .05*g)), q, k["r"]*(.1+.9*g), x
MERK = {}
def wann_(f):
    if f not in MERK: MERK[f] = wann(knospe(f))
    return MERK[f]
def dicke(tr, f, G): return max(.012, (.03+.1*(G-f)*weich(.25+G*.75)) if tr < 0 else (.022+.05*(G-f)))
def holz(t): # Punkte aller Triebe mit ihrer Dicke
    o = []
    for tr in range(-1, 3):
        G, P, _, _ = gang(tr, t)
        if G >= .02: n = 150 if tr < 0 else 50; o += [(P(i/n*G), dicke(tr, i/n*G, G)) for i in range(n+1)]
    return o
def frei(o, H_): return min([(o[0]-p).length-o[2]-d for p, d in H_ if abs(o[0].z-p.z) < .6] or [9])
PROBE = [3.2, 4.2, 5.2, 6.6, 7.6, 8.6, 9.6, 10.6, 11.6, 12.6]; fest = []; HOLZ = [holz(t) for t in PROBE]
for tr in range(-1, 3):
    m = 44 if tr < 0 else 13
    for i in range(m):
        for versuch in range(140):
            f = (.24+.6*(i+random.uniform(-1.5, 1.5))/m) if tr < 0 else (.16+.58*(i+random.uniform(-.8, .8))/m); rr = random.uniform(.18, .25)*(1 if tr < 0 else .92)*(1-.0012*versuch); k = dict(tr=tr, f=max(.1, f), w=i*GOLD*1.03+random.uniform(-1.4, 1.4), r=rr, ab=rr*random.uniform(1.06, 1.35)+.03)
            orte = [beerenort(k, t) for t in PROBE]
            if all(o is None or b is None or (o[0]-b[0]).length >= (o[2]+b[2])*1.07 for x in fest for o, b in zip(orte, x)) and all(o is None or frei(o, h) > -.02 for o, h in zip(orte, HOLZ)): fest.append(orte); neu(KU, "beere", **k); break
print("BEEREN", len(fest), flush=True)
# Tiefe: Die Kamera sieht ohne Fluchtpunkt. Jedes Blatt hat hinter Beeren und Zweig seine eigene Ebene, darum kann keins durch eine Beere, den Zweig oder ein anderes Blatt gleiten.
def richtung(k): d = Vector((.25, 0, 1)).normalized(); u, v = quer(d); return (u*math.cos(k["w"])+v*math.sin(k["w"])).y
for i, k in enumerate(sorted([k for k in teile if k["art"] != "beere"], key=richtung)): k["ebene"] = 6+i*4.6
def stellung(t):
    T = spitze(t)
    for tr, s, o in KUR:
        G, P, _, _ = gang(tr, t); o.hide_render = G < .02
        for i in range(48): f = i/47*G; p = P(f); s.points[i].co = (*p, 1); s.points[i].radius = max(.012, (.03+.1*(G-f)*weich(.25+G*.75)) if tr < 0 else (.022+.05*(G-f)))
    for k in teile:
        G, P, _, _ = gang(k["tr"], t); o = k["o"]; f = k["f"]
        if k["tr"] < 0: start = wann(knospe(f)); s = stelle(f, G)
        else: start = NW[k["tr"]]+.2+1.1*f; s = min(f, G)
        x = (t-start-(.6 if k["art"] == "beere" else 0))/1.8; o.hide_render = x <= 0
        if x <= 0: continue
        a = P(s); d = (P(min(1, s+.015))-P(max(0, s-.015))).normalized(); u, v = quer(d); q = u*math.cos(k["w"])+v*math.sin(k["w"]); g = weich(x)
        if k["art"] == "beere":
            pos, q, r, x = beerenort(k, t); rot = (q+Vector((0, 0, -.35))).to_track_quat("Z", "X"); o.matrix_world = Matrix.LocRotScale(pos, rot, Vector((r, r, r)))
            w = weich((x-.25)/.75); e = misch(ORA, ORA2, k["z"]); o.color = misch(GRUEN, GELB, w*2) if w < .5 else misch(GELB, e, w*2-1)
        else:
            auf = weich((x-.15)/.85); b = boe(t-f*.28); w = k["kipp"]*(.12+.88*auf)+(.05+.1*b)*math.sin(t*K0*3+k["z"]*20); ri = (d*math.cos(w)+q*math.sin(w)+Vector((.22*b, 0, -.12*auf))).normalized(); l = k["l"]*(.08+.92*g)
            rot = Matrix((ri, d.cross(q).normalized(), Vector((0, 0, 0)))); y = (d.cross(q)-ri*ri.dot(d.cross(q))).normalized(); z = ri.cross(y); br = (.15+.85*auf) if k["art"] == "blatt" else 1; M = Matrix((ri*l, y*l*br, z*l)).transposed().to_4x4(); M.translation = Vector((a.x, k["ebene"], a.z)); o.matrix_world = M; o.color = misch(BA, BB, k["z"])
# --- Licht und Kamera
def flaeche(ort, kraft, groesse, farbe): l = bpy.data.lights.new("L", "AREA"); l.energy = kraft; l.size = groesse; l.color = srgb(farbe)[:3]; o = bpy.data.objects.new("L", l); o.location = ort; o.rotation_euler = (Vector((0, 0, 0))-Vector(ort)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
flaeche((-6, -9, 9), 1500, 5, "FFF1DC"); flaeche((8, -6, 2), 420, 7, "FFE2C4"); flaeche((3, 8, 7), 1100, 4, "FFD9A8")
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = srgb("F3D3B4"); w.node_tree.nodes["Background"].inputs[1].default_value = .55
c = bpy.data.cameras.new("K"); c.type = "ORTHO"; c.ortho_scale = 12.3; c.sensor_fit = "VERTICAL"; k = bpy.data.objects.new("K", c); c.clip_end = 1500; k.location = (.62, -20, .1); k.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(k); sc.camera = k
import time
if len(sys.argv) > 6 and sys.argv[6] == "messen": # tiefstes Eindringen zweier Beeren über alle Bilder
    B_ = [k for k in teile if k["art"] == "beere"]; schlimm = []
    for n in range(0, 408, 3):
        o = [beerenort(k, n/30) for k in B_]
        for i in range(len(o)):
            for j in range(i):
                if o[i] and o[j]: e = (o[i][2]+o[j][2])-(o[i][0]-o[j][0]).length; (e > .015) and schlimm.append((round(e, 3), n, i, j))
    hz = sorted((round(frei(o, H_), 3), n) for n in range(0, 408, 12) for H_ in [holz(n/30)] for o in [beerenort(k, n/30) for k in B_] if o)[:6]; print("HOLZ", hz)
    print("EINDRINGEN", len(schlimm), sorted(schlimm, reverse=True)[:8]); sys.exit()
for n, t in enumerate(zeiten):
    a = time.time(); stellung(t); sc.render.filepath = "%s%04d.png" % (ziel, int(round(t*30)) if len(sys.argv) > 6 else n); bpy.ops.render.render(write_still=True); print("ZEIT", t, round(time.time()-a, 1), flush=True)
