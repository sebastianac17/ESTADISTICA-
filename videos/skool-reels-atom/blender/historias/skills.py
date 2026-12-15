# ---------------- la carpeta (la skill) ----------------
manila_bsdf_col = (0.86, 0.68, 0.42)
def xray_mat(name, color):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial"); p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*color, 1); p.inputs["Roughness"].default_value = 0.65; p.inputs["Sheen Weight"].default_value = 0.4
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (0.15, 0.6, 1.0, 1)
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
    mr = nt.nodes.new("ShaderNodeMath"); mr.operation = "MULTIPLY"; mr.inputs[1].default_value = 16.0; nt.links.new(lw.outputs["Facing"], mr.inputs[0]); nt.links.new(mr.outputs[0], em.inputs["Strength"])
    ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1])
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(p.outputs[0], mx.inputs[1]); nt.links.new(ad.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    m.blend_method = "BLEND"; m.shadow_method = "HASHED"; m.show_transparent_back = False
    return m, mx.inputs["Fac"]
mfold, XR = xray_mat("manila", manila_bsdf_col)
C = empty("carpeta")
box("atras", (0.24, 0.003, 0.31), (0, 0.004, 0), mfold, 0.0015, parent=C)
box("pestana", (0.09, 0.003, 0.03), (-0.07, 0.004, 0.169), mfold, 0.0015, parent=C)
gozne = empty("gozne", (0, -0.002, -0.155), parent=C)
box("frente", (0.24, 0.003, 0.29), (0, -0.002, 0.145), mfold, 0.0015, parent=gozne)
me, _ = img_mat("etq_carpeta", f"{TEX}/etq_anuncios-meta.png", 0.6)
etq_c = plane("etq_carpeta", 0.13, 0.03, (0.0, -0.0045, 0.24), me, rot=(math.pi / 2, 0, 0), parent=gozne)
HOJAS = []
for i, (n, dx) in enumerate([("skill", 0.0), ("scripts", -0.002), ("plantillas", 0.002)]):
    hm, _ = img_mat(f"hoja_{n}", f"{TEX}/hoja_{n}.png", 0.75)
    h = empty(f"h_{n}", (dx, 0.001 - i * 0.0008, 0), parent=C)
    pl = plane(f"pl_{n}", 0.21, 0.28, (0, 0, 0), hm, rot=(math.pi / 2, 0, 0), parent=h)
    empty(f"m_{n}", (0.05, -0.003, 0.02), parent=h)  # ancla del marcador numerado
    HOJAS.append(h)


FC = Vector((0, -0.06, 0.99)); SH = CAJAS["anuncios-meta"].location.copy()
t0, t1, t2, t3, t4, t5, t6 = T
shot(0, (-0.5, -0.92, 1.06), (0, 0.12, 0.87), 2.8)
shot(t1 - 0.2, (-0.12, -0.7, 0.99), SCR)
shot(t1 + 1.6, (0.06, -0.86, 1.04), FC + Vector((0, 0, 0.01)), 2.4)
shot(t2 + 0.2, (0.12, -0.8, 1.05), FC)
shot(t3 - 0.1, (-0.08, -0.78, 1.04), FC + Vector((0, 0, 0.04)))
shot(t3 + 1.2, (0.0, -1.12, 1.06), FC + Vector((0, 0, 0.06)))
shot(t4 - 0.05, (0.03, -1.14, 1.07), FC + Vector((0, 0, 0.06)))
shot(t4 + 1.3, (0.55, 0.05, 1.45), SH + Vector((0.1, 0, -0.02)), 2.4)
shot(t5 - 0.3, (0.72, 0.2, 1.42), SH + Vector((0, -0.12, 0)))
shot(t5 + 1.6, (-0.22, -0.68, 1.0), SCR, 2.8)
shot(t6 - 0.1, (-0.12, -0.62, 0.98), SCR)
shot(t6 + 2.5, (0.25, -1.55, 1.65), (0, 0.15, 0.95), 4.0)
shot(DUR, (0.3, -1.7, 1.75), (0, 0.15, 0.95))

# ---------------- animación de la carpeta y las hojas ----------------
key(C, "location", 0, SCR + Vector((0, 0.01, 0))); key(C, "scale", 0, Vector((0.001,) * 3))
key(C, "location", t1 + 0.15, SCR + Vector((0, -0.005, 0))); key(C, "scale", t1 + 0.15, Vector((0.12,) * 3))
key(C, "location", t1 + 1.4, FC); key(C, "scale", t1 + 1.4, Vector((1, 1, 1)))
key(C, "rotation_euler", t1 + 0.15, Vector((0, 0, -0.6))); key(C, "rotation_euler", t1 + 1.4, Vector((0.08, 0, 0.12))); key(C, "rotation_euler", t2 + 2.5, Vector((0.06, 0, -0.1)))
key(C, "rotation_euler", t3 + 2, Vector((0.05, 0, 0.06)))
key(XR, "default_value", t2, 0.0); key(XR, "default_value", t2 + 0.8, 0.88)
key(gozne, "rotation_euler", t2 + 0.3, Vector((0, 0, 0))); key(gozne, "rotation_euler", t2 + 1.2, Vector((-0.55, 0, 0)))
hs, hsc, hpl = HOJAS
key(hs, "location", t2 + 0.6, Vector((0, 0.001, 0))); key(hs, "location", t2 + 1.8, Vector((0, -0.05, 0.12)))
for h, dx, dz, rz in ((hsc, -0.125, 0.04, 0.2), (hpl, 0.125, 0.04, -0.2)):
    key(h, "location", t3 - 0.1, h.location.copy()); key(h, "rotation_euler", t3 - 0.1, Vector((0, 0, 0)))
    key(h, "location", t3 + 1.0, Vector((dx, -0.03, dz))); key(h, "rotation_euler", t3 + 1.0, Vector((0, 0, rz)))
key(hs, "location", t3 - 0.1, Vector((0, -0.05, 0.12))); key(hs, "location", t3 + 1.0, Vector((0, -0.07, 0.1)))
# todo vuelve a la carpeta y la carpeta vuela al estante
for h in HOJAS:
    key(h, "location", t4 - 0.1, h.location.copy()); key(h, "location", t4 + 0.6, Vector((0, 0.001, 0))); key(h, "rotation_euler", t4 + 0.6, Vector((0, 0, 0)))
key(XR, "default_value", t4, 0.88); key(XR, "default_value", t4 + 0.6, 0.0)
key(gozne, "rotation_euler", t4 + 0.1, Vector((-0.55, 0, 0))); key(gozne, "rotation_euler", t4 + 0.6, Vector((0, 0, 0)))
key(C, "location", t4 + 0.5, FC + Vector((0.02, 0, 0))); key(C, "scale", t4 + 0.5, Vector((1, 1, 1)))
key(C, "location", t4 + 1.4, SH + Vector((0, -0.3, 0))); key(C, "scale", t4 + 1.4, Vector((0.001,) * 3))
# la caja "anuncios-meta" sale del estante y brilla
cg = CAJAS["anuncios-meta"]; key(cg, "location", t4 + 1.5, SH); key(cg, "location", t4 + 2.3, SH + Vector((0, -0.16, 0.03)))
bsdf = brillo.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
key(bsdf, "default_value", t4 + 1.5, 0.0); key(bsdf, "default_value", t4 + 2.3, 12.0); key(bsdf, "default_value", t5 + 0.6, 12.0); key(bsdf, "default_value", t5 + 1.4, 0.0)
key(cg, "location", t5 + 0.4, SH + Vector((0, -0.16, 0.03))); key(cg, "location", t5 + 1.2, SH)
# la pantalla cambia al resultado
mfac = mx.inputs["Fac"]; key(mfac, "default_value", t5 + 0.6, 0.0); key(mfac, "default_value", t5 + 1.2, 1.0)

for ob in bpy.data.objects:
    if ob.animation_data and ob.animation_data.action:
        for fc in ob.animation_data.action.fcurves:
            for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.easing = "AUTO"

OBS = {"m1": bpy.data.objects["m_skill"], "m2": bpy.data.objects["m_scripts"], "m3": bpy.data.objects["m_plantillas"], "m4": cg}

