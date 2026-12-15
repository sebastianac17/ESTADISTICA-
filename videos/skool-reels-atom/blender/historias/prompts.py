# ---------------- historia "prompts": 3 placas de marca forman el prompt ----------------
pimg.image = bpy.data.images.load(f"{TEX}/pantalla_generica.png"); it2.image = bpy.data.images.load(f"{TEX}/pantalla_buena.png")
exec(open(os.path.join(_D, "historias", "_letrero.py")).read())

# placas acrílicas (colores de marca) con número y texto
COLS = [(0.12, 0.32, 1.0), (0.08, 0.7, 0.42), (1.0, 0.45, 0.08)]
NOMBRES = [("1", "ROL + CONTEXTO"), ("2", "TAREA"), ("3", "FORMATO")]
blanco = mat("letras", (1, 1, 1), 0.3, emis=(1, 1, 1), es=3)
PLACAS = []; Z0 = 0.75 + 0.062
for i, (c, (n, nombre)) in enumerate(zip(COLS, NOMBRES)):
    g = empty(f"placa{i}", (-0.25 + i * 0.25, -0.24, Z0))
    acr = mat(f"acrilico{i}", c, 0.12, coat=1.0, emis=c, es=0.6)
    box(f"cuerpo{i}", (0.22, 0.026, 0.12), (0, 0, 0), acr, 0.01, parent=g)
    texto(f"num{i}", n, 0.05, (-0.078, -0.0135, 0.025), blanco, g)
    sz = 0.026 if len(nombre) > 8 else 0.034
    texto(f"txt{i}", nombre, sz, (0.012, -0.0135, -0.022), blanco, g)
    empty(f"mk{i}", (0, 0, -0.064), parent=g)  # borde inferior: la línea baja hacia la tarjeta
    PLACAS.append(g)

t0, t1, t2, t3, t4, t5, t6 = T
P0, P1, P2 = [g.location.copy() for g in PLACAS]
# caídas con rebote en el inicio de cada paso
for g, tl in zip(PLACAS, (t2, t3, t4)):
    p = g.location.copy(); a = tl + 0.15
    key(g, "location", 0, p + Vector((0, 0, 0.9))); key(g, "location", a - 0.01, p + Vector((0, 0, 0.9)))
    key(g, "rotation_euler", a - 0.01, Vector((0.4, 0.0, 0.9)))
    key(g, "location", a + 0.35, p); key(g, "rotation_euler", a + 0.35, Vector((0, 0, 0)))
    key(g, "location", a + 0.45, p + Vector((0, 0, 0.025))); key(g, "location", a + 0.56, p)
    # vuelan a la pantalla (el prompt entra a la IA)
    k = list(PLACAS).index(g); v0 = t5 + 0.25 + k * 0.22
    key(g, "location", v0, p); key(g, "scale", v0, Vector((1, 1, 1)))
    key(g, "location", v0 + 0.55, SCR + Vector((0, -0.02, 0))); key(g, "scale", v0 + 0.55, Vector((0.05, 0.05, 0.05)))
    key(g, "rotation_euler", v0 + 0.55, Vector((0, 0, 0.6)))
mfac = mx.inputs["Fac"]; key(mfac, "default_value", t5 + 0.9, 0.0); key(mfac, "default_value", t5 + 1.3, 1.0)
pe = pm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
key(pe, "default_value", t5 + 0.85, 2.2); key(pe, "default_value", t5 + 1.0, 5.0); key(pe, "default_value", t5 + 1.4, 2.2)

shot(0, (0.02, -0.4, 0.93), SCR, 2.6)
shot(t0 + 4.6, (-0.05, -0.52, 0.95), SCR + Vector((0, 0, -0.01)))
shot(t1 - 0.1, (0.0, -1.0, 1.12), Vector((0, -0.08, 0.86)), 3.2)
shot(t2 + 0.4, (-0.36, -0.82, 0.97), P0 + Vector((0, 0, 0.04)), 2.6)
shot(t3 - 0.2, (-0.28, -0.82, 0.97), P0 + Vector((0.05, 0, 0.04)))
shot(t3 + 0.5, (0.0, -0.84, 0.98), P1 + Vector((0, 0, 0.04)))
shot(t4 - 0.2, (0.06, -0.84, 0.98), P1 + Vector((0.05, 0, 0.04)))
shot(t4 + 0.5, (0.36, -0.82, 0.97), P2 + Vector((0, 0, 0.04)))
shot(t5 - 0.15, (0.0, -1.02, 1.08), Vector((0, -0.08, 0.86)), 3.2)
shot(t5 + 1.0, (0.0, -0.8, 1.0), SCR + Vector((0, -0.05, -0.03)))
shot(t5 + 2.2, (0.04, -0.45, 0.94), SCR, 2.6)
shot(t6 - 0.1, (0.02, -0.5, 0.95), SCR)
shot(t6 + 2.2, (0.15, -1.45, 1.45), Vector((0, 0.6, 1.2)), 4.5)
shot(DUR, (0.2, -1.6, 1.55), Vector((0, 0.7, 1.25)))
OBS = {"m1": bpy.data.objects["mk0"], "m2": bpy.data.objects["mk1"], "m3": bpy.data.objects["mk2"], "m4": bpy.data.objects["letrero"]}
