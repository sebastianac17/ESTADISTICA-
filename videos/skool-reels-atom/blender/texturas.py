"""Texturas 2D para la escena realista (PIL): pantallas, hojas de la skill y etiquetas de carpetas."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.join(os.path.dirname(__file__), "tex"); os.makedirs(D, exist_ok=True)
FB = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"; FR = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
FS = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"; FM = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
f = lambda p, s: ImageFont.truetype(p, s)

def rr(d, box, r, fill, outline=None, w=0): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=w)

def pantalla(nombre, mensajes, titulo="Chat con IA"):
    W, H = 1600, 1000; im = Image.new("RGB", (W, H), "#1a1a1e"); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 330, H), fill="#121215")
    d.text((40, 50), titulo, font=f(FB, 34), fill="#e8e6e3")
    for i, t in enumerate(["Nuevo chat", "Skills", "Proyectos", "Historial"]):
        rr(d, (24, 140 + i * 70, 306, 196 + i * 70), 14, "#24242a" if i == 1 else None); d.text((48, 152 + i * 70), t, font=f(FS, 28), fill="#c9c6c0")
    y = 90
    for quien, txt, col in mensajes:
        fnt = f(FS if quien == "yo" else FR, 34); lines = []; cur = ""
        for w in txt.split(" "):
            if d.textlength(cur + w, font=fnt) > 820: lines.append(cur); cur = ""
            cur += w + " "
        lines.append(cur); h = 40 + 48 * len(lines)
        x0 = W - 80 - 900 if quien == "yo" else 400
        rr(d, (x0, y, x0 + 900, y + h), 26, "#2b2a33" if quien == "yo" else "#1f2a26" if col else "#222228", outline=col, w=3 if col else 0)
        for k, l in enumerate(lines): d.text((x0 + 34, y + 22 + k * 48), l, font=fnt, fill=col or "#ece9e4")
        y += h + 34
    rr(d, (400, H - 130, W - 80, H - 50), 40, "#26262c"); d.text((450, H - 108), "Escribe un mensaje…", font=f(FR, 32), fill="#8b8890")
    im.save(f"{D}/{nombre}.png")

pantalla("pantalla_chat", [("yo", "Crea el anuncio de mi tienda de café para Meta", None),
                           ("ia", "Usando la skill: anuncios-meta ✓", "#5be3a5"),
                           ("ia", "Titular: ¿Tu mañana sin buen café? · Texto: Pide hoy y te llega a casa. · Botón: Comprar", None)])
pantalla("pantalla_doc", [("yo", "Haz la propuesta para el cliente nuevo", None),
                          ("ia", "Usando la skill: propuestas ✓", "#5be3a5"),
                          ("ia", "Propuesta lista con tu formato: objetivos, plan, precios y próximos pasos.", None)])

def hoja(nombre, titulo, lineas, mono=False, acento="#2f6bff"):
    W, H = 900, 1200; im = Image.new("RGB", (W, H), "#f4f1ea"); d = ImageDraw.Draw(im)
    for y in range(0, H, 3): d.line((0, y, W, y), fill=(244 - (y * 7 % 5), 241 - (y * 3 % 4), 234))
    d.rectangle((0, 0, W, 150), fill=acento); d.text((60, 42), titulo, font=f(FB, 64), fill="white")
    fnt = f(FM if mono else FR, 34)
    for i, l in enumerate(lineas):
        col = "#8a3dff" if l.startswith(("#", "---", "def ", "name", "description")) else "#2a2a33"
        d.text((60, 210 + i * 62), l, font=f(FB, 36) if l.startswith("#") else fnt, fill=col)
    im = im.filter(ImageFilter.GaussianBlur(0.4)); im.save(f"{D}/{nombre}.png")

hoja("hoja_skill", "SKILL.md", ["---", "name: anuncios-meta", "description: crea anuncios", "  para Meta con mi estilo", "---", "# Pasos", "1. Lee el producto y el público", "2. Escribe 3 titulares", "3. Usa la plantilla de copy", "4. Revisa el tono de la marca", "# Reglas", "- Nada de promesas falsas", "- Llamado a la acción claro"])
hoja("hoja_scripts", "scripts/", ["# crear_campana.py", "def crear_campana(p):", "    copy = plantilla(p)", "    img  = medidas(1080, 1350)", "    return publicar(copy, img)", "", "# revisar_copy.py", "def revisar(texto):", "    return tono_marca(texto)"], mono=True, acento="#18a86e")
hoja("hoja_plantillas", "plantillas/", ["# copy_anuncio.md", "Titular: ______________", "Problema: _____________", "Solución: _____________", "Prueba: _______________", "Botón: ________________", "", "# brief_cliente.md", "Marca · Público · Oferta"], acento="#ff8a1f")

ETQ = ["anuncios-meta", "informes", "propuestas", "correos", "n8n-flujos", "landing-pages", "prompts", "guiones-reels", "clientes-crm", "facturas", "seo-blog", "soporte"]
for e in ETQ:
    im = Image.new("RGB", (600, 140), "#fbfaf6"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 599, 139), outline="#d9d4c8", width=4)
    s = 62
    while d.textlength(e, font=f(FB, s)) > 540: s -= 2
    d.text((300, 70), e, font=f(FB, s), fill="#23232b", anchor="mm"); im.save(f"{D}/etq_{e}.png")
print("ok", len(os.listdir(D)))

# ---- video de prompts: respuesta genérica vs. respuesta lista ----
pantalla("pantalla_generica", [("yo", "hazme un anuncio", None),
                               ("ia", "¡Claro! Aquí tienes un anuncio: Descubre nuestros productos de calidad. Tenemos lo que necesitas al mejor precio. ¡No esperes más y visítanos hoy!", "#ff5a6a")])
pantalla("pantalla_buena", [("yo", "Eres experto en anuncios para una cafetería en Bogotá. Escribe 3 anuncios para Meta del combo desayuno. En tabla: titular, texto y botón.", None),
                            ("ia", "1 · ¿Arrancas sin desayunar? · Café + pan de bono por $12.900 · Pedir ahora", "#5be3a5"),
                            ("ia", "2 · Tu mañana empieza aquí · Combo listo en 5 min · Reservar", "#5be3a5")])

# ---- video de creativos (Meta): panel con 1 anuncio vs. varios creativos, y 3 celulares ----
def panel(nombre, filas, linea, col_linea):
    W, H = 1600, 1000; im = Image.new("RGB", (W, H), "#17181d"); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 330, H), fill="#111216"); d.text((40, 50), "Panel de anuncios", font=f(FB, 30), fill="#e8e6e3")
    for i, t in enumerate(["Campañas", "Creativos", "Públicos", "Resultados"]):
        rr(d, (24, 140 + i * 70, 306, 196 + i * 70), 14, "#24252c" if i == 1 else None); d.text((48, 152 + i * 70), t, font=f(FS, 28), fill="#c9c6c0")
    d.text((400, 60), "Creativos activos", font=f(FB, 40), fill="#f1efea")
    rr(d, (400, 130, 1520, 430), 22, "#1e2027")
    pts = [(440 + k * (1040 / (len(linea) - 1)), 400 - v * 240) for k, v in enumerate(linea)]
    d.line(pts, fill=col_linea, width=7, joint="curve")
    for p in pts: d.ellipse((p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8), fill=col_linea)
    y = 470
    for txt, tag, col in filas:
        rr(d, (400, y, 1520, y + 74), 16, "#202229"); rr(d, (420, y + 12, 470, y + 62), 10, col)
        d.text((495, y + 18), txt, font=f(FS, 30), fill="#e9e6e1")
        tw = d.textlength(tag, font=f(FB, 24)); rr(d, (1500 - tw - 40, y + 18, 1500, y + 56), 19, None, outline=col, w=3)
        d.text((1500 - tw - 20, y + 23), tag, font=f(FB, 24), fill=col); y += 88
    im.save(f"{D}/{nombre}.png")

panel("panel_uno", [("Anuncio único · imagen", "POCAS SEÑALES", "#ff5a6a")], [0.12, 0.15, 0.13, 0.16, 0.14, 0.15, 0.13], "#ff5a6a")
panel("panel_varios", [("Gancho: ¿Tu café se enfría?", "APRENDIENDO", "#2f6bff"), ("Carrusel: 3 combos", "ENCONTRÓ PÚBLICO", "#18b26b"),
                       ("Video: así lo preparamos", "ENCONTRÓ PÚBLICO", "#18b26b"), ("Imagen: oferta de hoy", "APRENDIENDO", "#ff8a1f"),
                       ("Gancho: antes de las 9", "ENCONTRÓ PÚBLICO", "#18b26b")], [0.1, 0.18, 0.27, 0.42, 0.55, 0.72, 0.9], "#2ee59d")

def cel(nombre, fondo, acento, titulo, cuerpo, dibujo):
    W, H = 540, 1080; im = Image.new("RGB", (W, H), fondo); d = ImageDraw.Draw(im)
    d.text((W / 2, 70), "Patrocinado", font=f(FS, 24), fill="#ffffffaa", anchor="mm")
    dibujo(d, W, H, acento)
    y = 690
    for l in titulo: d.text((W / 2, y), l, font=f(FB, 50), fill="white", anchor="mm"); y += 62
    d.text((W / 2, y + 18), cuerpo, font=f(FS, 28), fill="#ffffffcc", anchor="mm")
    rr(d, (90, 950, 450, 1025), 37, acento); d.text((W / 2, 988), "Ver más", font=f(FB, 32), fill="white", anchor="mm")
    im.save(f"{D}/{nombre}.png")

def taza(d, W, H, a):
    d.ellipse((120, 560, 420, 600), fill="#00000055"); d.rounded_rectangle((150, 330, 390, 580), 40, fill="#f4efe6")
    d.ellipse((340, 390, 450, 500), outline="#f4efe6", width=22); d.ellipse((165, 325, 375, 365), fill="#6b3d22")
    for k in range(3): d.arc((200 + k * 50, 190, 250 + k * 50, 320), 200, 340, fill="#ffffff99", width=8)
def carrusel(d, W, H, a):
    for k, c in enumerate(("#ffd27a", "#ff9a6b", "#ffffff")):
        x = 70 + k * 150; d.rounded_rectangle((x, 200 + k * 30, x + 250, 560 + k * 30), 28, fill=c, outline="#00000033", width=4)
    for k in range(3): d.ellipse((235 + k * 30, 625, 251 + k * 30, 641), fill="white" if k == 0 else "#ffffff66")
def publico(d, W, H, a):
    for r, al in ((230, "33"), (165, "55"), (100, "88")): d.ellipse((270 - r, 400 - r, 270 + r, 400 + r), outline="#ffffff" + al, width=10)
    for k in range(14):
        import math as m; t = k * 0.45; rr_ = 60 + (k * 37) % 170
        x, y = 270 + rr_ * m.cos(t), 400 + rr_ * m.sin(t); d.ellipse((x - 14, y - 14, x + 14, y + 14), fill="white")

cel("cel_gancho", "#1b3fd6", "#2f6bff", ["¿Tu café se", "enfría antes", "de las 9?"], "Combo desayuno a domicilio", taza)
cel("cel_carrusel", "#0f8f57", "#18b26b", ["Desliza y", "elige tu combo"], "Carrusel · 3 opciones", carrusel)
cel("cel_amplio", "#d8620c", "#ff8a1f", ["Público", "amplio"], "El sistema encuentra a tu cliente", publico)
print("ok creativos")
