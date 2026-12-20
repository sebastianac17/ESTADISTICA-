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
- **Voz:** GRATIS con Kokoro (decisión del usuario: 0 créditos). `python3 tools/voz_kokoro.py` (voz ef_dora, latina) y luego `python3 tools/sonido.py`. NO uses ElevenLabs para la voz. La música y los efectos de ElevenLabs ya pagados están en `../skool-reels-estilos/public/audio/` (reutilizables sin costo).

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

**Ejecución programada (un video cada 2 h):**
- Tema: `python3 ../skool-reels-3d/tools/siguiente.py` (módulo, subtema y ángulo de venta). Al terminar: `--avanzar`.
- Cada video tiene su propia historia 3D en `blender/historias/<historia>.py` (ejemplos: `skills.py`, `prompts.py`, `creativos.py`), con el letrero de neón PUBLICIDADS (`_letrero.py`), texturas nuevas en `texturas.py` y `spec.historia`.
- Revisa fotos (`blender -b -P blender/escena.py -- still F 50`) antes del render completo; QA con una tira de cuadros del MP4 final.
- Requisitos si el contenedor es nuevo: `apt-get install -y libegl1 libgl1-mesa-dri libegl-mesa0`; `pip install --break-system-packages kokoro-onnx soundfile` y los modelos de Kokoro en `~/.cache/kokoro` (ver skill viral-3d-code); `npm ci` en `../skool-reels-3d`.
- Sin cifras inventadas ni promesas de ingresos. CTA final a Imperio IA en Skool (US$25/mes).
