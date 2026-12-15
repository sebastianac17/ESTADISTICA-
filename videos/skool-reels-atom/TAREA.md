# Formato realista "Atom" (serie Skool · PUBLICIDADS / Imperio IA)

Es un mundo 3D realista grabado en una sola toma: la cámara vuela sin cortes entre los elementos.

**Qué se ve:**
- Un escritorio con portátil, una carpeta-skill que se vuelve de rayos X y una estantería de skills.
- Marcadores numerados que siguen a los objetos 3D.
- Sellos MITO / REALIDAD.
- Subtítulos arriba y la tarjeta CTA de Imperio IA al final.

**Herramientas:**
- **3D:** Blender 4.0 EEVEE (`blender/escena.py`), con texturas generadas en `blender/texturas.py`.
  - En servidores sin GPU necesita `libegl1 libgl1-mesa-dri libegl-mesa0`.
- **Gráficos:** Remotion (`src/Atom.tsx`), que reutiliza `node_modules` de `../skool-reels-3d` mediante un enlace simbólico.
- **Voz:** ElevenLabs flash v2.5, una toma (ver `../skool-reels-3d/TAREA.md`). Después: `tools/voz_eleven.py` y `tools/sonido.py`.

**Pasos:**
1. Escribe el guion en `specs/<id>.json` con un campo `toma` por línea, y cópialo a `public/spec.json`.
2. Genera la voz y la mezcla.
3. Ejecuta `bash tools/producir.sh blender`. Tarda unos 60–90 min:
   - renderiza a 15 fps, 720p y 10 muestras;
   - luego se interpola a 30 fps y se reescala a 1080×1920.
4. Ejecuta `bash tools/producir.sh placa`.
5. Ejecuta `bash tools/producir.sh render`.
6. Haz control de calidad con fotogramas sueltos antes de entregar.

Las tomas de cámara se definen con `shot(...)` en `escena.py`, sincronizadas con el inicio de cada línea de `public/words.json`.
