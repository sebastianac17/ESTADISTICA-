# letrero de neón PUBLICIDADS (común a varias historias)
FONTB = bpy.data.fonts.load("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf")

def texto(name, body, size, loc, m, parent, extr=0.0015, align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = body; cu.font = FONTB; cu.size = size; cu.extrude = extr; cu.align_x = align; cu.align_y = "CENTER"
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = (math.pi / 2, 0, 0); o.parent = parent; return o

# letrero de neón de la marca en la pared
neon_b = mat("neon_blanco", (1, 1, 1), 0.3, emis=(1.0, 0.97, 0.94), es=14)
neon_a = mat("neon_azul", (0.2, 0.4, 1), 0.3, emis=(0.18, 0.42, 1.0), es=22)
ln = empty("letrero", (0, 1.385, 1.40))
t1_ = texto("neon1", "PUBLICID", 0.16, (-0.13, 0, 0), neon_b, ln, 0.008, "RIGHT")
t2_ = texto("neon2", "ADS", 0.16, (-0.125, 0, 0), neon_a, ln, 0.008, "LEFT")
bpy.ops.curve.primitive_bezier_curve_add(location=(0, 0, 0)); arc = bpy.context.object; arc.name = "sonrisa"
sp = arc.data.splines[0]; p0, p1 = sp.bezier_points
p0.co = (-0.11, 0, -0.1); p0.handle_left = (-0.13, 0, -0.08); p0.handle_right = (-0.04, 0, -0.16)
p1.co = (0.2, 0, -0.09); p1.handle_left = (0.12, 0, -0.16); p1.handle_right = (0.22, 0, -0.07)
arc.data.bevel_depth = 0.006; arc.data.materials.append(neon_a); arc.parent = ln; arc.rotation_euler = (0, 0, 0)
nl = bpy.data.lights.new("neon_luz", "AREA"); nl.energy = 25; nl.color = (0.35, 0.55, 1.0); nl.size = 1.0
nlo = bpy.data.objects.new("neon_luz", nl); bpy.context.collection.objects.link(nlo); nlo.location = (0, 1.25, 1.5); nlo.rotation_euler = (math.radians(90), 0, 0)

