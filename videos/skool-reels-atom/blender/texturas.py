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
