"""5 identidades visuales para elegir (misma voz y guion, mundos distintos).
Uso: ESTILO=neon|estudio|cristal|diorama|tipo blender -b -P blender/estilos.py -- still F [pct] | render 1 99999 [pct]
Cortes: C1, C2 (cambios de plano en cada frase) y C3 (cierre con el logo de la marca)."""
import os, math, random
_A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skool-reels-atom", "blender")
_src = open(os.path.join(_A, "base.py")).read()
_head, _rest = _src.split("# ---------------- mundo y luces ----------------")
_room, _ = _rest.split("# ---------------- cámara ----------------")
exec(_head)
ESTILO = os.environ.get("ESTILO", "neon"); random.seed(7)
WD = W["words"]; C1, C2 = L[1]["a"] - 0.12, L[2]["a"] - 0.12; C3 = L[2]["b"] + 0.25
ee.use_motion_blur = True; ee.motion_blur_shutter = 0.6
_D = _A  # para _letrero.py
FONTB = bpy.data.fonts.load("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf")
AZ, VE, NA, RO = (0.12, 0.32, 1.0), (0.08, 0.7, 0.42), (1.0, 0.45, 0.08), (1.0, 0.08, 0.12)

def wt(i): return WD[i]["a"]
def texto(name, body, size, loc, m, parent=None, extr=0.0015, align="CENTER", bev=0.0, rot=(math.pi / 2, 0, 0)):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = body; cu.font = FONTB; cu.size = size; cu.extrude = extr; cu.align_x = align; cu.align_y = "CENTER"
    cu.bevel_depth = bev; cu.bevel_resolution = 3
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = rot; o.parent = parent; return o
def es(m): return m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
def bc(m): return m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
def celular(name, tex, loc, col, s=1.0):
    g = empty(name, loc); g.scale = (s, s, s)
    ch = mat(name + "_ch", (0.03, 0.03, 0.035), 0.25, metal=0.6, coat=0.6)
    box(name + "_c", (0.08, 0.009, 0.164), (0, 0, 0), ch, 0.006, parent=g)
    box(name + "_aro", (0.083, 0.006, 0.167), (0, 0.002, 0), mat(name + "_aro", col, 0.2, metal=0.3, emis=col, es=1.2), 0.006, parent=g)
    sm, it = img_mat(name + "_p", f"{TEX}/{tex}.png", 0.06, emis=1.6)
    plane(name + "_p", 0.072, 0.144, (0, -0.0047, 0), sm, parent=g); return g, sm
def foco(name, kind, loc, target, energy, color, size=1.0, spot=0.8):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == "AREA": d.size = size; d.shape = "DISK"
    if kind == "SPOT": d.spot_size = spot; d.spot_blend = 0.6; d.shadow_soft_size = size
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    tg = empty(name + "_t", target); c = o.constraints.new("TRACK_TO"); c.target = tg; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"; return o
def logo(loc, m_pub, m_ads, size=0.16, extr=0.02, bev=0.0):
    g = empty("logo", loc)
    texto("lg1", "PUBLICID", size, (-0.13 * size / 0.16, 0, 0), m_pub, g, extr, "RIGHT", bev)
    texto("lg2", "ADS", size, (-0.125 * size / 0.16, 0, 0), m_ads, g, extr, "LEFT", bev)
    bpy.ops.curve.primitive_bezier_curve_add(location=(0, 0, 0)); arc = bpy.context.object; k = size / 0.16
    p0, p1 = arc.data.splines[0].bezier_points
    p0.co = (-0.11 * k, 0, -0.1 * k); p0.handle_left = (-0.13 * k, 0, -0.08 * k); p0.handle_right = (-0.04 * k, 0, -0.16 * k)
    p1.co = (0.2 * k, 0, -0.09 * k); p1.handle_left = (0.12 * k, 0, -0.16 * k); p1.handle_right = (0.22 * k, 0, -0.07 * k)
    arc.data.bevel_depth = 0.006 * k; arc.data.materials.append(m_ads); arc.parent = g
    for ch in g.children: ch.location.x += 0.375 * k  # centra el logo en su grupo
    return g
CAMS = []
def camara(nombre, t0, lens=40, fstop=2.4):
    cd = bpy.data.cameras.new(nombre); cd.lens = lens; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36; cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.clip_start = 0.01; cd.clip_end = 200
    c = bpy.data.objects.new(nombre, cd); bpy.context.collection.objects.link(c); m = empty(nombre + "_m")
    tc = c.constraints.new("TRACK_TO"); tc.target = m; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"; cd.dof.focus_object = m
    mk = sc.timeline_markers.new(nombre, frame=F(t0)); mk.camera = c
    if not CAMS: sc.camera = c
    CAMS.append(c); return c, m
def mov(cm, t, pos, tgt): c, m = cm; key(c, "location", t, Vector(pos)); key(m, "location", t, Vector(tgt))
def sacudir(cm, t, amp=0.02, n=6):
    c, _ = cm; base = c.location.copy()
    for i in range(n): key(c, "location", t + i / 30, base + Vector((random.uniform(-amp, amp), 0, random.uniform(-amp, amp)) if i < n - 1 else (0, 0, 0)))
def golpe(o, t, desde=Vector((0, 0, 0.5)), s0=0.0):  # entrada con rebote
    p = o.location.copy(); key(o, "scale", 0, Vector((s0, s0, s0))); key(o, "scale", t - 0.01, Vector((s0, s0, s0)))
    key(o, "location", 0, p + desde); key(o, "location", t - 0.01, p + desde)
    key(o, "scale", t + 0.18, Vector((1.12, 1.12, 1.12))); key(o, "location", t + 0.18, p); key(o, "scale", t + 0.3, Vector((1, 1, 1)))
def mundo(color, fuerza=1.0):
    wd = bpy.data.worlds.new("mundo"); sc.world = wd; wd.use_nodes = True
    bgn = wd.node_tree.nodes["Background"]; bgn.inputs["Color"].default_value = (*color, 1); bgn.inputs["Strength"].default_value = fuerza; return wd
def puntos(n, centro, r0, r1, z, rad, cols, t_on, dt):
    out = []
    for i in range(n):
        a = random.uniform(0, 2 * math.pi); r = random.uniform(r0, r1)
        c = cols[i % len(cols)]; m = mat(f"pt{i}", c, 0.3, emis=c, es=0.0)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=rad, subdivisions=2, location=(centro[0] + r * math.cos(a), centro[1] + r * math.sin(a), z)); o = bpy.context.object
        o.data.materials.append(m); bpy.ops.object.shade_smooth(); ti = t_on + dt * (r - r0) / max(1e-3, r1 - r0)
        key(es(m), "default_value", 0, 0.0); key(es(m), "default_value", ti, 0.0); key(es(m), "default_value", ti + 0.15, 25.0); key(es(m), "default_value", ti + 0.5, 8.0)
        out.append((o, m, ti, r))
    return out

# =====================================================================================
if ESTILO == "neon":        # 1) NOCHE NEÓN: escritorio realista + neón de marca, cortes whip
    exec(_room)
    pimg.image = bpy.data.images.load(f"{TEX}/panel_uno.png")
    exec(open(os.path.join(_A, "historias", "_letrero.py")).read())
    bpy.data.objects["letrero"].location.x += 0.375
    PH = Vector((0.12, -0.2, 0.752 + 0.082)); cel, _ = celular("cel", "cel_gancho", PH, AZ)
    box("soporte", (0.06, 0.03, 0.012), PH + Vector((0, 0.012, -0.076)), mat("sop", (0.03, 0.03, 0.035), 0.3), 0.004)
    pts = puntos(36, (PH.x, PH.y), 0.09, 0.32, 0.756, 0.006, [AZ, VE, NA], C1 + 0.4, 1.6)
    laser = box("laser", (0.12, 0.004, 0.0015), PH + Vector((0, -0.012, 0.09)), mat("laser", AZ, 0.2, emis=(0.3, 0.6, 1.0), es=60), 0)
    for k_, tt in enumerate((C1 + 0.2, C1 + 1.1)):
        key(laser, "location", tt, PH + Vector((0, -0.012, 0.09))); key(laser, "location", tt + 0.8, PH + Vector((0, -0.012, -0.085)))
    key(laser, "scale", 0, Vector((0, 0, 0))); key(laser, "scale", C1 + 0.15, Vector((0, 0, 0))); key(laser, "scale", C1 + 0.2, Vector((1, 1, 1)))
    key(laser, "scale", C1 + 1.95, Vector((1, 1, 1))); key(laser, "scale", C1 + 2.0, Vector((0, 0, 0)))
    roja = foco("roja", "AREA", (0.6, -0.5, 1.1), PH, 0, (1.0, 0.1, 0.12), 0.6)
    key(roja.data, "energy", C2 + 0.2, 0); key(roja.data, "energy", C2 + 0.6, 12)
    k_ = bpy.data.lights["key"]; key(k_, "energy", C2 + 0.2, 150); key(k_, "energy", C2 + 0.7, 25); key(k_, "color", C2 + 0.2, (1.0, 0.86, 0.72)); key(k_, "color", C2 + 0.7, (0.75, 0.8, 1.0))
    for o, m, ti, r in pts:  # en el plano 3 casi nadie sigue encendido
        if r > 0.14: key(es(m), "default_value", C2 + 0.3, 8.0); key(es(m), "default_value", C2 + 0.9, 0.0)
    nb = bpy.data.materials["neon_blanco"]; na_ = bpy.data.materials["neon_azul"]
    for m, e1 in ((nb, 14), (na_, 22)):
        for tt, v in ((C3 - 0.05, e1), (C3 + 0.08, e1 * 3), (C3 + 0.14, e1 * 0.4), (C3 + 0.22, e1 * 3.5), (C3 + 0.6, e1 * 1.6)): key(es(m), "default_value", tt, v)
    a = camara("c1", 0, 55, 1.8); mov(a, 0, (0.27, -0.62, 0.87), PH + Vector((0, 0, 0.02))); mov(a, C1, (0.17, -0.4, 0.855), PH + Vector((0, 0, 0.0)))
    b = camara("c2", C1, 40, 2.2); mov(b, C1, (-0.2, -0.45, 0.98), PH); mov(b, C2, (0.02, -0.52, 1.02), PH + Vector((0, 0, -0.02)))
    c = camara("c3", C2, 30, 3.5); mov(c, C2, (0.22, -0.55, 0.9), PH); mov(c, C3, (0.1, -1.25, 1.32), Vector((0.08, -0.1, 0.8)))
    d = camara("c4", C3, 24, 2.8); mov(d, C3, (0.0, -0.45, 1.2), Vector((0, 1.385, 1.36))); mov(d, DUR, (0.0, -0.05, 1.3), Vector((0, 1.385, 1.36)))

elif ESTILO == "estudio":   # 2) ESTUDIO BLANCO PREMIUM: ciclorama infinito, producto héroe, minimalismo
    sc.view_settings.exposure = -0.2; mundo((0.82, 0.84, 0.88), 1.0)
    plane("piso", 40, 40, (0, 0, 0), mat("piso", (0.86, 0.87, 0.9), 0.3, coat=0.4), rot=(0, 0, 0))
    foco("top", "AREA", (0, -0.3, 3.0), (0, 0, 0.3), 500, (1, 1, 1), 3.5); foco("key", "AREA", (-1.4, -1.2, 1.4), (0, 0, 0.35), 220, (1, 0.93, 0.85), 1.5)
    foco("rim", "AREA", (1.2, 1.2, 1.0), (0, 0, 0.35), 260, (0.55, 0.7, 1.0), 1.0)
    PH = Vector((0, 0, 0.36)); cel, _ = celular("cel", "cel_gancho", PH, AZ, 1.6)
    for tt, rz in ((0, -0.55), (C1, -0.12), (C2, 0.0), (C3, 0.25)): key(cel, "rotation_euler", tt, Vector((0.08, 0, rz)))
    anillo = empty("anillo", PH); cols = [AZ, VE, NA, (1, 0.8, 0.2), (0.9, 0.9, 0.95)]
    esferas = []
    for i in range(14):
        a_ = i / 14 * 2 * math.pi; m = mat(f"bola{i}", cols[i % 5], 0.15, coat=1.0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(0.26 * math.cos(a_), 0.26 * math.sin(a_), 0.03 * math.sin(3 * a_))); o = bpy.context.object
        o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.parent = anillo; esferas.append(o)
    key(anillo, "scale", 0, Vector((0, 0, 0))); key(anillo, "scale", C1 + 0.1, Vector((0, 0, 0))); key(anillo, "scale", C1 + 0.6, Vector((1, 1, 1)))
    key(anillo, "rotation_euler", C1, Vector((0, 0, 0))); key(anillo, "rotation_euler", C2 + 0.6, Vector((0, 0, 2.4)))
    key(anillo, "scale", C2 + 0.2, Vector((1, 1, 1))); key(anillo, "scale", C2 + 1.2, Vector((5, 5, 5)))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.0025, location=PH); sc_ = bpy.context.object
    sc_.data.materials.append(mat("scan", AZ, 0.2, emis=(0.3, 0.55, 1.0), es=30))
    key(sc_, "scale", 0, Vector((0, 0, 0))); key(sc_, "scale", C1 + 0.2, Vector((0, 0, 0))); key(sc_, "scale", C1 + 0.3, Vector((1, 1, 1)))
    key(sc_, "location", C1 + 0.3, PH + Vector((0, 0, 0.15))); key(sc_, "location", C1 + 1.6, PH + Vector((0, 0, -0.15))); key(sc_, "scale", C1 + 1.65, Vector((1, 1, 1))); key(sc_, "scale", C1 + 1.75, Vector((0, 0, 0)))
    negro = mat("negro", (0.015, 0.015, 0.02), 0.35, coat=0.6); azul = mat("azul", AZ, 0.25, coat=0.8, emis=AZ, es=0.6)
    LG = Vector((6, 0, 0.12)); lg = logo(LG, negro, azul, 0.2, 0.05, 0.004); lg.rotation_euler = (0, 0, 0)
    golpe(lg, C3 + 0.15, Vector((0, 0, 0.15)), 0.6)
    a = camara("c1", 0, 85, 2.0); mov(a, 0, (0.42, -1.25, 0.5), PH); mov(a, C1, (0.3, -1.1, 0.45), PH)
    b = camara("c2", C1, 50, 2.8); mov(b, C1, (0.0, -0.95, 0.42), PH); mov(b, C2, (0.0, -0.82, 0.4), PH)
    c = camara("c3", C2, 35, 4.0); mov(c, C2, (0.5, -1.9, 0.9), PH + Vector((0, 0, -0.08))); mov(c, C3, (0.9, -3.6, 1.8), PH + Vector((0, 0, -0.1)))
    d = camara("c4", C3, 35, 4.0); mov(d, C3, (5.6, -3.5, 0.6), LG + Vector((0, 0, 0.05))); mov(d, DUR, (6.3, -3.0, 0.45), LG + Vector((0, 0, 0.05)))

elif ESTILO == "cristal":   # 3) CRISTAL HOLOGRÁFICO: vacío oscuro, haces volumétricos, paneles de vidrio
    sc.view_settings.exposure = -0.4; wd = mundo((0.003, 0.004, 0.01), 1.0)
    vs = wd.node_tree.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = 0.035
    wd.node_tree.links.new(vs.outputs[0], wd.node_tree.nodes["World Output"].inputs["Volume"]); ee.volumetric_tile_size = "8"; ee.volumetric_end = 12
    plane("piso", 30, 30, (0, 0, 0), mat("espejo", (0.01, 0.012, 0.02), 0.08, coat=1.0), rot=(0, 0, 0))
    foco("azul", "SPOT", (-1.6, -0.6, 2.6), (0, 0, 0.5), 2500, (0.2, 0.45, 1.0), 0.05, 0.6); foco("naranja", "SPOT", (1.6, 0.7, 2.4), (0, 0, 0.45), 1800, (1.0, 0.45, 0.1), 0.05, 0.5)
    foco("relleno", "AREA", (0, -1.5, 0.8), (0, 0, 0.5), 25, (0.6, 0.7, 1), 2.0)
    PH = Vector((0, 0, 0.55)); cel, _ = celular("cel", "cel_gancho", PH, (0.3, 0.75, 1.0), 1.5)
    for i, tt in enumerate((0, 2, 4, 6, 8, 10)): key(cel, "location", tt, PH + Vector((0, 0, 0.015 * (-1) ** i)))
    aro = empty("aro", PH); TX = ["panel_varios", "cel_carrusel", "cel_amplio", "panel_uno", "cel_gancho", "cel_carrusel"]
    for i, tx in enumerate(TX):
        a_ = i / 6 * 2 * math.pi; m, it = img_mat(f"vid{i}", f"{TEX}/{tx}.png", 0.05, emis=1.4)
        m.blend_method = "BLEND"; b_ = m.node_tree.nodes["Principled BSDF"]; b_.inputs["Alpha"].default_value = 0.55
        w_, h_ = (0.32, 0.2) if tx.startswith("panel") else (0.14, 0.28)
        p = plane(f"vid{i}", w_, h_, (0.5 * math.cos(a_), 0.5 * math.sin(a_), 0.1 * math.sin(2 * a_)), m, rot=(math.pi / 2, 0, a_ + math.pi / 2), parent=aro)
    key(aro, "rotation_euler", 0, Vector((0, 0, 0.6))); key(aro, "rotation_euler", C2, Vector((0, 0, -1.2)))
    key(aro, "scale", C2 + 0.1, Vector((1, 1, 1))); key(aro, "scale", C2 + 0.9, Vector((0.001, 0.001, 0.001)))
    gm = mat("rejilla", AZ, 0.2, emis=(0.25, 0.7, 1.0), es=40)
    for j in range(2):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.002, location=PH); r_ = bpy.context.object; r_.data.materials.append(gm)
        t0_ = C1 + 0.15 + j * 0.55
        key(r_, "scale", 0, Vector((0, 0, 0))); key(r_, "scale", t0_ - 0.01, Vector((0, 0, 0))); key(r_, "scale", t0_, Vector((1, 1, 1)))
        key(r_, "location", t0_, PH + Vector((0, 0, 0.2))); key(r_, "location", t0_ + 1.0, PH + Vector((0, 0, -0.2))); key(r_, "scale", t0_ + 1.0, Vector((1, 1, 1))); key(r_, "scale", t0_ + 1.05, Vector((0, 0, 0)))
    pts = puntos(60, (0, 0), 0.25, 1.3, 0.55, 0.006, [(0.3, 0.8, 1.0)], C1 + 0.5, 1.8)
    for o, m, ti, r in pts: o.location.z = random.uniform(0.15, 1.1); key(es(m), "default_value", C2 + 0.2, 8.0); key(es(m), "default_value", C2 + 0.8, 0.0)
    rojo = foco("roja", "SPOT", (0, -0.2, 2.2), PH, 0, (1.0, 0.08, 0.1), 0.05, 0.3); key(rojo.data, "energy", C2 + 0.1, 0); key(rojo.data, "energy", C2 + 0.5, 3000)
    for nm in ("azul", "naranja"): key(bpy.data.lights[nm], "energy", C2 + 0.1, bpy.data.lights[nm].energy); key(bpy.data.lights[nm], "energy", C2 + 0.6, 150)
    vidrio = mat("vidrio", (0.6, 0.8, 1.0), 0.05, emis=(0.5, 0.75, 1.0), es=1.5); azg = mat("azg", AZ, 0.1, emis=(0.25, 0.5, 1.0), es=12)
    LG = Vector((7, 0, 0.6)); lg = logo(LG, vidrio, azg, 0.2, 0.025, 0.003); golpe(lg, C3 + 0.12, Vector((0, 0, 0)), 0.0)
    foco("lg_luz", "SPOT", (7, -1.0, 1.8), LG, 1500, (0.3, 0.55, 1.0), 0.05, 0.7)
    a = camara("c1", 0, 32, 1.8); mov(a, 0, (0.15, -1.6, 0.72), PH); mov(a, C1, (0.05, -0.6, 0.6), PH)
    b = camara("c2", C1, 40, 2.4); mov(b, C1, (-0.6, -0.75, 0.75), PH); mov(b, C2, (0.55, -0.8, 0.7), PH)
    c = camara("c3", C2, 28, 4.0); mov(c, C2, (0.0, -0.9, 0.6), PH); mov(c, C3, (0.0, -2.6, 1.1), PH + Vector((0, 0, 0.05)))
    d = camara("c4", C3, 35, 4.0); mov(d, C3, (6.5, -3.4, 0.8), LG); mov(d, DUR, (7.3, -3.0, 0.65), LG)

elif ESTILO == "diorama":   # 4) DIORAMA MINIATURA: ciudad de juguete, tilt-shift, radar de alcance
    sc.view_settings.exposure = -0.5; mundo((0.5, 0.66, 0.92), 1.3)
    sun = bpy.data.lights.new("sol", "SUN"); sun.energy = 3.2; sun.angle = 0.12; so = bpy.data.objects.new("sol", sun); bpy.context.collection.objects.link(so); so.rotation_euler = (0.75, 0.2, 0.6)
    foco("relleno", "AREA", (-1.5, -2, 1.5), (0, 0, 0), 150, (1, 0.9, 0.8), 3.0)
    plane("mesa", 30, 30, (0, 0, -0.1), mat("mesa", (0.92, 0.88, 0.8), 0.5), rot=(0, 0, 0))
    bpy.ops.mesh.primitive_cylinder_add(radius=1.0, depth=0.1, location=(0, 0, -0.05), vertices=96); bpy.context.object.data.materials.append(mat("pasto", (0.22, 0.55, 0.28), 0.7))
    calle = mat("calle", (0.25, 0.26, 0.3), 0.8)
    box("calle1", (1.9, 0.12, 0.004), (0, -0.25, 0.002), calle, 0); box("calle2", (0.12, 1.9, 0.004), (0.3, 0, 0.002), calle, 0)
    cols = [AZ, VE, NA, (1, 0.85, 0.3), (0.95, 0.95, 0.97), (0.9, 0.4, 0.5)]
    for i in range(22):
        x, y = random.uniform(-0.8, 0.8), random.uniform(-0.1, 0.8)
        if math.hypot(x, y) > 0.9 or abs(x - 0.3) < 0.1 or math.hypot(x, y) < 0.22: continue
        h = random.uniform(0.08, 0.3); box(f"ed{i}", (0.1, 0.1, h), (x, y, h / 2), mat(f"ed{i}", cols[i % 6], 0.45), 0.008)
    hoja = mat("hoja", (0.15, 0.45, 0.2), 0.6); tronco = mat("tronco", (0.35, 0.22, 0.12), 0.7)
    for i in range(16):
        x, y = random.uniform(-0.85, 0.85), random.uniform(-0.85, -0.35)
        if math.hypot(x, y) > 0.92: continue
        bpy.ops.mesh.primitive_cone_add(radius1=0.03, depth=0.08, location=(x, y, 0.06)); bpy.context.object.data.materials.append(hoja)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.006, depth=0.03, location=(x, y, 0.015)); bpy.context.object.data.materials.append(tronco)
    PH = Vector((0, 0.05, 0.25)); cel, scr = celular("cel", "cel_gancho", PH, AZ, 3.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.1, minor_radius=0.004, location=(0, 0.05, 0.01)); radar = bpy.context.object
    radar.data.materials.append(mat("radar", AZ, 0.2, emis=(0.3, 0.6, 1.0), es=20))
    key(radar, "scale", 0, Vector((0, 0, 0))); key(radar, "scale", C1 + 0.3, Vector((0.01, 0.01, 1))); key(radar, "scale", C1 + 1.5, Vector((3.2, 3.2, 1))); key(radar, "scale", C1 + 1.55, Vector((0, 0, 0)))
    gris = (0.5, 0.5, 0.52); gente = []
    for i in range(46):
        a_ = random.uniform(0, 2 * math.pi); r = random.uniform(0.18, 0.88); x, y = r * math.cos(a_), 0.05 + r * math.sin(a_) * 0.9
        m = mat(f"per{i}", gris, 0.5); bpy.ops.mesh.primitive_cylinder_add(radius=0.011, depth=0.03, location=(x, y, 0.015)); o = bpy.context.object; o.data.materials.append(m)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.011, location=(x, y, 0.04)); hd = bpy.context.object; hd.data.materials.append(m); hd.parent = o; hd.location = (0, 0, 0.025)
        if r < 0.36:  # solo los cercanos se enteran del anuncio
            ti = C1 + 0.3 + 1.2 * r / 0.36; c_ = cols[i % 3]
            key(bc(m), "default_value", ti, (*gris, 1)); key(bc(m), "default_value", ti + 0.1, (*c_, 1))
            p = o.location.copy(); key(o, "location", ti, p); key(o, "location", ti + 0.12, p + Vector((0, 0, 0.04))); key(o, "location", ti + 0.26, p)
    tonos = [mat(f"bl{i}", c_, 0.35, coat=0.5) for i, c_ in enumerate([AZ, VE, NA, (1, 0.85, 0.3)])]
    LG = Vector((0, -0.62, 0.075)); g = empty("logo", LG)
    for i, ch in enumerate("PUBLICIDADS"):
        o = texto(f"ch{i}", ch, 0.11, (-0.36 + i * 0.072, 0, 0), tonos[i % 4] if i < 8 else tonos[0], g, 0.02, "CENTER", 0.004); golpe(o, C3 + 0.1 + i * 0.05, Vector((0, 0, 0.35)), 0.0)
    a = camara("c1", 0, 50, 1.4); mov(a, 0, (1.4, -1.8, 1.5), PH); mov(a, C1, (0.8, -1.1, 0.8), PH)
    b = camara("c2", C1, 38, 1.6); mov(b, C1, (-1.0, -1.0, 0.75), Vector((0, 0.05, 0.1))); mov(b, C2, (-0.55, -1.35, 0.65), Vector((0, 0.05, 0.1)))
    c = camara("c3", C2, 35, 2.5); mov(c, C2, (0.15, -0.6, 1.6), Vector((0, 0.05, 0))); mov(c, C3, (0.2, -0.8, 2.8), Vector((0, 0.05, 0)))
    d = camara("c4", C3, 35, 2.8); mov(d, C3, (0.3, -2.3, 0.55), LG); mov(d, DUR, (-0.15, -2.0, 0.42), LG)

elif ESTILO == "tipo":      # 5) TIPOGRAFÍA CINÉTICA 3D: las palabras son el escenario
    sc.view_settings.exposure = -0.6; mundo((0.008, 0.02, 0.09), 1.0)
    plane("piso", 60, 60, (0, 0, 0), mat("piso", (0.003, 0.006, 0.02), 0.6), rot=(0, 0, 0))
    foco("key", "AREA", (0, -3, 4), (0, 0, 1), 900, (1, 1, 1), 4.0); foco("rim", "AREA", (0, 3, 2), (0, 0, 1), 900, (1.0, 0.5, 0.15), 3.0)
    for x in (6, 12, 18):
        foco(f"key{x}", "AREA", (x, -3, 4), (x, 0, 1), 900, (1, 1, 1), 4.0); foco(f"rim{x}", "AREA", (x, 3, 2), (x, 0, 1), 900, (1.0, 0.5, 0.15) if x != 12 else (1, 0.1, 0.15), 3.0)
    bl = mat("blanco", (0.92, 0.93, 0.96), 0.25, coat=0.8); az = mat("azul", AZ, 0.2, coat=0.8, emis=AZ, es=1.5); na = mat("naranja", NA, 0.25, coat=0.6, emis=NA, es=1.2); ro = mat("rojo", RO, 0.25, coat=0.6, emis=RO, es=1.5)
    def palabra(txt, loc, size, m, t, desde=Vector((0, 0, 0.8)), rot=0.0):
        o = texto("w_" + txt, txt, size, loc, m, None, 0.08, "CENTER", 0.012); o.rotation_euler = (math.pi / 2, 0, rot); golpe(o, t, desde); return o
    # plano 1 (x=0): "META" -> "TU ANUNCIO" = "TU SEGMENTACIÓN"
    palabra("META", (0, 0, 2.05), 0.26, na, wt(1)); palabra("TU ANUNCIO", (0, 0, 1.6), 0.42, bl, wt(3)); palabra("=", (0, 0, 1.2), 0.42, na, wt(5))
    palabra("TU", (0, 0, 0.82), 0.42, bl, wt(6)); palabra("SEGMENTACIÓN", (0, 0, 0.42), 0.36, az, wt(7), Vector((0, -1.5, 0)))
    # plano 2 (x=6): pasillo de palabras
    palabra("EL SISTEMA", (6 - 0.3, 0.0, 1.5), 0.36, bl, wt(8)); palabra("LEE", (6 + 0.4, 1.2, 1.0), 0.5, az, wt(10))
    palabra("TU CREATIVO", (6 - 0.2, 2.4, 1.6), 0.4, na, wt(11)); palabra("Y DECIDE", (6 + 0.3, 3.6, 1.0), 0.36, bl, wt(13))
    palabra("A QUIÉN", (6, 4.8, 1.4), 0.5, az, wt(15))
    # plano 3 (x=12): "1 ANUNCIO" ... "NO ALCANZA"
    palabra("POR ESO,", (12, 0, 2.05), 0.3, na, wt(18))
    palabra("1 ANUNCIO", (12, 0, 1.55), 0.46, bl, wt(20)); palabra("NO", (12, 0, 1.05), 0.5, ro, wt(23), Vector((0, -2, 0))); palabra("ALCANZA", (12, 0, 0.58), 0.5, ro, wt(24), Vector((0, -2, 0)))
    LG = Vector((18, 0, 1.2)); lg = logo(LG, bl, az, 0.5, 0.08, 0.012); golpe(lg, C3 + 0.1, Vector((0, -1.5, 0)), 0.0)
    a = camara("c1", 0, 35, 4.0); mov(a, 0, (0.6, -4.6, 1.7), Vector((0, 0, 1.35))); mov(a, C1, (-0.3, -3.9, 1.3), Vector((0, 0, 1.2)))
    b = camara("c2", C1, 28, 3.5); mov(b, C1, (6.0, -2.4, 1.3), Vector((6, 0.6, 1.3))); mov(b, C2, (6.0, 3.0, 1.25), Vector((6, 6.0, 1.3)))
    c = camara("c3", C2, 35, 4.0); mov(c, C2, (12.4, -3.3, 1.3), Vector((12, 0, 1.1))); mov(c, C3, (11.8, -4.4, 1.15), Vector((12, 0, 1.05)))
    sacudir(c, wt(23) + 0.18, 0.05); sacudir(c, wt(24) + 0.18, 0.05)
    d = camara("c4", C3, 35, 5.0); mov(d, C3, (18.5, -8.2, 1.4), LG); mov(d, DUR, (17.7, -7.2, 1.2), LG)
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.data.specular_factor = 0.15

for ob in bpy.data.objects:
    if ob.animation_data and ob.animation_data.action and ob.type == "CAMERA": pass
OBS = {}
exec(open(os.path.join(_A, "salida.py")).read())
