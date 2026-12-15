"""Escena realista tipo "Atom" (una sola toma, cámara que vuela, rayos X con marcadores numerados).
Uso:  blender -b -P blender/escena.py -- marcadores            -> public/marcadores.json
      blender -b -P blender/escena.py -- render INI FIN [ESC]   -> out/frames/####.png  (ESC = % de resolución)
      blender -b -P blender/escena.py -- still F                -> out/still_F.png
Tiempos de cada toma: public/words.json (líneas) + public/spec.json."""
import bpy, json, math, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX = os.path.join(ROOT, "blender", "tex")
W = json.load(open(f"{ROOT}/public/words.json")); FPS = 30
L = W["lines"]; T = [l["a"] for l in L]; DUR = W["dur"]; NF = int(math.ceil(DUR * FPS))
F = lambda t: int(round(t * FPS)) + 1
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["marcadores"]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = NF
sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
ee = sc.eevee; ee.taa_render_samples = int(os.environ.get("MUESTRAS", "16")); ee.use_gtao = True; ee.gtao_distance = 0.25; ee.gtao_factor = 1.2
ee.use_bloom = True; ee.bloom_intensity = 0.04; ee.bloom_threshold = 0.9; ee.bloom_radius = 5
ee.use_ssr = True; ee.use_ssr_refraction = True; ee.use_soft_shadows = True; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
ee.use_volumetric_lights = True
try:
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    sc.view_settings.view_transform = "Filmic"; sc.view_settings.look = "Medium High Contrast"
sc.view_settings.exposure = -0.9

# ---------------- utilidades ----------------
def mat(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, coat=0.0, emis=None, es=0.0, sheen=0.0, ss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Subsurface Weight"].default_value = ss
    if emis: b.inputs["Emission Color"].default_value = (*emis, 1); b.inputs["Emission Strength"].default_value = es
    return m
def img_mat(name, path, rough=0.5, emis=0.0, base_dark=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    it = nt.nodes.new("ShaderNodeTexImage"); it.image = bpy.data.images.load(path)
    if emis > 0:
        nt.links.new(it.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emis
        b.inputs["Base Color"].default_value = (0.005, 0.005, 0.006, 1)
    else:
        nt.links.new(it.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough; return m, it
def link(o):
    bpy.context.collection.objects.link(o) if o.name not in bpy.context.collection.objects else None
def box(name, size, loc, m, bev=0.002, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bev > 0:
        md = o.modifiers.new("bev", "BEVEL"); md.width = bev; md.segments = 3; md.harden_normals = False
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.data.use_auto_smooth = True
    if parent: o.parent = parent
    return o
def plane(name, w, h, loc, m, rot=(math.pi / 2, 0, 0), parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent
    return o
def key(o, path, t, v):
    setattr(o, path, v); o.keyframe_insert(path, frame=F(t))

# ---------------- mundo y luces ----------------
wd = bpy.data.worlds.new("mundo"); sc.world = wd; wd.use_nodes = True
bg = wd.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = (0.012, 0.012, 0.022, 1); bg.inputs["Strength"].default_value = 1.0
def area(name, loc, target, energy, color, size):
    d = bpy.data.lights.new(name, "AREA"); d.energy = energy; d.color = color; d.size = size; d.shape = "DISK"
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    tg = bpy.data.objects.new(name + "_t", None); bpy.context.collection.objects.link(tg); tg.location = target
    c = o.constraints.new("TRACK_TO"); c.target = tg; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"; return o
area("key", (-1.3, -1.2, 2.1), (0, 0.05, 0.85), 150, (1.0, 0.86, 0.72), 1.4)
area("rim", (1.0, 1.0, 1.7), (0, 0.0, 0.9), 160, (0.45, 0.6, 1.0), 1.0)
area("fill", (0.6, -1.6, 1.0), (0, 0, 0.9), 12, (0.7, 0.6, 1.0), 2.0)
area("estante", (0.6, 0.3, 2.0), (1.15, 1.27, 1.35), 45, (1.0, 0.9, 0.8), 0.8)

# ---------------- habitación ----------------
plaster = mat("pared", (0.018, 0.02, 0.032), 0.9)
box("pared", (8, 0.1, 3.2), (0, 1.45, 1.4), plaster, 0)
madera = bpy.data.materials.new("madera"); madera.use_nodes = True; nt = madera.node_tree; b = nt.nodes["Principled BSDF"]
tc_ = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 26, 1.2)
nt.links.new(tc_.outputs["Object"], mp.inputs["Vector"])
wv = nt.nodes.new("ShaderNodeTexNoise"); wv.inputs["Scale"].default_value = 3.0; wv.inputs["Detail"].default_value = 9; wv.inputs["Roughness"].default_value = 0.62
nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
cr = nt.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = 0.35; cr.color_ramp.elements[1].position = 0.7
cr.color_ramp.elements[0].color = (0.11, 0.05, 0.022, 1); cr.color_ramp.elements[1].color = (0.3, 0.16, 0.075, 1)
nt.links.new(wv.outputs["Fac"], cr.inputs["Fac"]); nt.links.new(cr.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.38; b.inputs["Coat Weight"].default_value = 0.5; b.inputs["Coat Roughness"].default_value = 0.12
bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.05; nt.links.new(wv.outputs["Fac"], bm.inputs["Height"]); nt.links.new(bm.outputs["Normal"], b.inputs["Normal"])
box("escritorio", (2.4, 1.1, 0.04), (0, 0.0, 0.73), madera, 0.006)
# guirnalda de luces cálidas en la pared (bokeh con el desenfoque)
luz = mat("bombillo", (1, 0.8, 0.5), 0.3, emis=(1.0, 0.62, 0.3), es=40)
for i in range(46):
    x = -2.2 + i * 0.1; z = 1.95 - 0.18 * math.sin(math.pi * ((x + 2.2) % 1.5) / 1.5)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, location=(x, 1.38, z), segments=12, ring_count=8); bpy.context.object.data.materials.append(luz)
azul = mat("neon", (0.2, 0.4, 1), 0.3, emis=(0.25, 0.45, 1.0), es=25)
box("neon", (1.2, 0.02, 0.018), (-1.1, 1.38, 1.35), azul, 0.004)

# ---------------- portátil ----------------
alu = mat("aluminio", (0.32, 0.33, 0.36), 0.3, 1.0, coat=0.2)
negro = mat("teclado", (0.02, 0.02, 0.025), 0.55)
LP = Vector((0, 0.05, 0.75))
box("base", (0.34, 0.23, 0.014), LP + Vector((0, 0, 0.007)), alu, 0.004)
box("teclado", (0.29, 0.1, 0.002), LP + Vector((0, 0.035, 0.0145)), negro, 0.001)
box("trackpad", (0.11, 0.065, 0.001), LP + Vector((0, -0.07, 0.0142)), mat("trackpad", (0.25, 0.26, 0.28), 0.22, 1.0), 0.001)
for r in range(5):
    for c in range(13):
        box(f"k{r}{c}", (0.0185, 0.0165, 0.003), LP + Vector((-0.132 + c * 0.022, 0.075 - r * 0.0195, 0.0158)), negro, 0.0008)
bis = empty("bisagra", LP + Vector((0, 0.115, 0.014))); bis.rotation_euler = (math.radians(-15), 0, 0)
box("tapa", (0.34, 0.006, 0.225), (0, 0.003, 0.1125), alu, 0.003, parent=bis)
pm, pimg = img_mat("pantalla", f"{TEX}/pantalla_chat.png", 0.08, emis=2.2)
# segunda imagen (resultado) mezclada por un factor animado
nt = pm.node_tree; b = nt.nodes["Principled BSDF"]; it2 = nt.nodes.new("ShaderNodeTexImage"); it2.image = bpy.data.images.load(f"{TEX}/pantalla_doc.png")
mx = nt.nodes.new("ShaderNodeMixRGB"); nt.links.new(pimg.outputs["Color"], mx.inputs[1]); nt.links.new(it2.outputs["Color"], mx.inputs[2]); nt.links.new(mx.outputs["Color"], b.inputs["Emission Color"])
plane("pantalla", 0.318, 0.199, (0, -0.0005, 0.115), pm, rot=(math.pi / 2, 0, 0), parent=bis)

# ---------------- objetos del escritorio ----------------
ceramica = mat("ceramica", (0.86, 0.83, 0.78), 0.22, coat=0.6)
bpy.ops.mesh.primitive_cylinder_add(radius=0.042, depth=0.1, location=(0.33, -0.12, 0.8), vertices=48); tz = bpy.context.object; tz.data.materials.append(ceramica)
md = tz.modifiers.new("b", "BEVEL"); md.width = 0.004; md.segments = 3; bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(radius=0.037, depth=0.002, location=(0.33, -0.12, 0.845), vertices=48); bpy.context.object.data.materials.append(mat("cafe", (0.06, 0.025, 0.01), 0.08, coat=1))
bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.007, location=(0.378, -0.12, 0.8), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(ceramica); bpy.ops.object.shade_smooth()
box("libreta", (0.16, 0.22, 0.012), (-0.36, -0.14, 0.756), mat("cuero", (0.04, 0.035, 0.04), 0.6, sheen=0.3), 0.004, rot=(0, 0, 0.25))
bpy.ops.mesh.primitive_cylinder_add(radius=0.004, depth=0.15, location=(-0.3, -0.16, 0.766), rotation=(math.pi / 2, 0, 1.2)); bpy.context.object.data.materials.append(mat("oro", (0.9, 0.7, 0.35), 0.2, 1.0))
bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.09, location=(-0.62, 0.3, 0.795), vertices=40); bpy.context.object.data.materials.append(mat("barro", (0.55, 0.25, 0.14), 0.7))
hoja_v = mat("planta", (0.08, 0.32, 0.12), 0.45, ss=0.3)
for i in range(9):
    a = i * 2.4; bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(-0.62 + 0.03 * math.cos(a), 0.3 + 0.03 * math.sin(a), 0.86 + (i % 3) * 0.02))
    o = bpy.context.object; o.scale = (0.5, 1.0, 1.6); o.rotation_euler = (0.5 * math.cos(a), 0.5 * math.sin(a), a); o.data.materials.append(hoja_v); bpy.ops.object.shade_smooth()

# ---------------- estante con skills ----------------
box("repisa", (1.0, 0.27, 0.025), (1.15, 1.27, 1.22), madera, 0.004)
ETQ = ["anuncios-meta", "informes", "propuestas", "correos", "n8n-flujos", "landing-pages", "prompts", "guiones-reels", "clientes-crm", "facturas", "seo-blog", "soporte"]
COL = [(0.1, 0.25, 0.75), (0.75, 0.15, 0.18), (0.1, 0.5, 0.3), (0.85, 0.55, 0.1), (0.35, 0.15, 0.6), (0.12, 0.45, 0.6), (0.6, 0.2, 0.45), (0.2, 0.2, 0.24), (0.55, 0.4, 0.2), (0.1, 0.35, 0.55), (0.7, 0.3, 0.1), (0.25, 0.5, 0.15)]
CAJAS = {}
for i, (e, c) in enumerate(zip(ETQ, COL)):
    g = empty(f"caja_{e}", (0.71 + i * 0.075, 1.27, 1.385))
    box(f"lomo_{e}", (0.062, 0.24, 0.3), (0, 0, 0), mat(f"carton_{e}", c, 0.55, sheen=0.2), 0.004, parent=g)
    m, _ = img_mat(f"etq_{e}", f"{TEX}/etq_{e}.png", 0.6)
    plane(f"etiq_{e}", 0.22, 0.05, (0, -0.1205, 0.0), m, rot=(math.pi / 2, math.pi / 2, 0), parent=g)
    CAJAS[e] = g
brillo = mat("brillo", (0.3, 0.9, 0.6), 0.3, emis=(0.18, 1.0, 0.55), es=0.0)
halo = box("halo", (0.082, 0.004, 0.322), (0, -0.117, 0), brillo, 0.003, parent=CAJAS["anuncios-meta"])


# ---------------- cámara ----------------
cd = bpy.data.cameras.new("cam"); cd.lens = 38; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36; cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.2; cd.clip_start = 0.01
cam = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(cam); sc.camera = cam
mira = empty("mira"); tc = cam.constraints.new("TRACK_TO"); tc.target = mira; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
cd.dof.focus_object = mira
SCR = Vector((0, 0.192, 0.865))
def shot(t, campos, target, fstop=None):
    key(cam, "location", t, Vector(campos)); key(mira, "location", t, Vector(target))
    if fstop: cd.dof.aperture_fstop = fstop; cd.dof.keyframe_insert("aperture_fstop", frame=F(t))
SPEC = json.load(open(f"{ROOT}/public/spec.json"))
OBS = {}  # marcadores que exporta cada historia

