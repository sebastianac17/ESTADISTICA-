# ---------------- historia "creativos": en Meta el creativo es la segmentación ----------------
pimg.image = bpy.data.images.load(f"{TEX}/panel_uno.png"); it2.image = bpy.data.images.load(f"{TEX}/panel_varios.png")
exec(open(os.path.join(_D, "historias", "_letrero.py")).read())

# tres celulares con creativos distintos (colores de marca)
COLS = [(0.12, 0.32, 1.0), (0.08, 0.7, 0.42), (1.0, 0.45, 0.08)]
CEL = ["cel_gancho", "cel_carrusel", "cel_amplio"]
chasis = mat("chasis", (0.03, 0.03, 0.035), 0.25, metal=0.6, coat=0.6)
PLACAS = []; Z0 = 0.752 + 0.082
for i, (c, tex) in enumerate(zip(COLS, CEL)):
    g = empty(f"placa{i}", (-0.25 + i * 0.25, -0.24, Z0))
    box(f"cuerpo{i}", (0.08, 0.009, 0.164), (0, 0, 0), chasis, 0.006, parent=g)
    aro = mat(f"aro{i}", c, 0.2, metal=0.3, emis=c, es=1.2)
    box(f"aro{i}", (0.083, 0.006, 0.167), (0, 0.002, 0), aro, 0.006, parent=g)
    sm, _ = img_mat(f"pant{i}", f"{TEX}/{tex}.png", 0.06, emis=1.6)
    plane(f"pant{i}", 0.072, 0.144, (0, -0.0047, 0), sm, parent=g)
    box(f"base{i}", (0.06, 0.03, 0.012), (0, 0.012, -0.076), chasis, 0.004, parent=g)
    empty(f"mk{i}", (0, 0, -0.088), parent=g)
    PLACAS.append(g)

t0, t1, t2, t3, t4, t5, t6 = T
P0, P1, P2 = [g.location.copy() for g in PLACAS]
for g, tl in zip(PLACAS, (t2, t3, t4)):
    p = g.location.copy(); a = tl + 0.15
    key(g, "location", 0, p + Vector((0, 0, 0.9))); key(g, "location", a - 0.01, p + Vector((0, 0, 0.9)))
    key(g, "rotation_euler", a - 0.01, Vector((0.3, 0.0, 2.4)))
    key(g, "location", a + 0.38, p); key(g, "rotation_euler", a + 0.38, Vector((0, 0, 0)))
    key(g, "location", a + 0.48, p + Vector((0, 0, 0.02))); key(g, "location", a + 0.6, p)
    k = PLACAS.index(g); v0 = t5 + 0.25 + k * 0.22
    key(g, "location", v0, p); key(g, "scale", v0, Vector((1, 1, 1))); key(g, "rotation_euler", v0, Vector((0, 0, 0)))
    key(g, "location", v0 + 0.55, SCR + Vector((0, -0.02, 0))); key(g, "scale", v0 + 0.55, Vector((0.05, 0.05, 0.05)))
    key(g, "rotation_euler", v0 + 0.55, Vector((0, 0, 0.6)))

# "público amplio": anillo de luz que se expande sobre el escritorio
bpy.ops.mesh.primitive_torus_add(major_radius=0.1, minor_radius=0.003, location=(0.25, -0.24, 0.754)); ring = bpy.context.object; ring.name = "anillo"
rm = mat("anillo", (0.02, 0.01, 0.005), 0.3, emis=(1.0, 0.5, 0.12), es=0.0); ring.data.materials.append(rm)
rs = rm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
for s_, tt, e in ((0.001, 0, 0.0), (0.001, t4 + 0.69, 0.0), (0.2, t4 + 0.7, 0.0), (0.3, t4 + 0.8, 18.0), (2.4, t4 + 2.4, 12.0), (3.4, t4 + 3.0, 0.0), (0.001, t4 + 3.05, 0.0)):
    key(ring, "scale", tt, Vector((s_, s_, 1))); key(rs, "default_value", tt, e)

mfac = mx.inputs["Fac"]; key(mfac, "default_value", t5 + 0.9, 0.0); key(mfac, "default_value", t5 + 1.3, 1.0)
pe = pm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
key(pe, "default_value", t5 + 0.85, 2.2); key(pe, "default_value", t5 + 1.0, 5.0); key(pe, "default_value", t5 + 1.4, 2.2)

shot(0, (0.02, -0.4, 0.93), SCR, 2.6)
shot(t1 - 0.2, (-0.05, -0.52, 0.95), SCR + Vector((0, 0, -0.01)))
shot(t1 + 2.6, (0.0, -1.0, 1.12), Vector((0, -0.08, 0.86)), 3.2)
shot(t2 + 0.4, (-0.32, -0.62, 0.93), P0 + Vector((0, 0, 0.03)), 2.6)
shot(t3 - 0.2, (-0.25, -0.62, 0.93), P0 + Vector((0.05, 0, 0.03)))
shot(t3 + 0.5, (0.0, -0.63, 0.93), P1 + Vector((0, 0, 0.03)))
shot(t4 - 0.2, (0.06, -0.63, 0.93), P1 + Vector((0.05, 0, 0.03)))
shot(t4 + 0.5, (0.32, -0.64, 0.94), P2 + Vector((0, 0, 0.02)))
shot(t4 + 2.4, (0.3, -0.95, 1.1), P2 + Vector((-0.05, 0, 0.0)))
shot(t5 - 0.05, (0.0, -1.02, 1.08), Vector((0, -0.08, 0.86)), 3.2)
shot(t5 + 1.0, (0.0, -0.8, 1.0), SCR + Vector((0, -0.05, -0.03)))
shot(t5 + 2.2, (0.04, -0.45, 0.94), SCR, 2.6)
shot(t6 - 0.1, (0.02, -0.5, 0.95), SCR)
shot(t6 + 2.2, (0.15, -1.45, 1.45), Vector((0, 0.6, 1.2)), 4.5)
shot(DUR, (0.2, -1.6, 1.55), Vector((0, 0.7, 1.25)))
OBS = {"m1": bpy.data.objects["mk0"], "m2": bpy.data.objects["mk1"], "m3": bpy.data.objects["mk2"], "m4": bpy.data.objects["letrero"]}
