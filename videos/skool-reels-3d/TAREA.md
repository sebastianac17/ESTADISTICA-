# Serie de reels de la comunidad Imperio IA (Skool): formato 3D de referencia

Este es el formato **aprobado**, que replica la línea gráfica del video de referencia del usuario (PUBLICIDADS / Imperio IA):
- fondo azul noche y morado, con el logo PUBLICIDADS en una pastilla arriba;
- celulares 3D realistas e inclinados que cuentan la historia en su pantalla, con emoji animado, contador "▶ vistas", dedo que toca y corazones;
- ventana de chat, fila de negocios con toldos, tarjetas de flujo y comparación con ✔/✖;
- subtítulos arriba que pasan de gris a blanco, con caja de selección azul en las palabras clave;
- glitch RGB en los cortes;
- cierre con la tarjeta neón verde "US$25/mes · UNIRME AHORA · TOCA EL BOTÓN DE ABAJO".

La voz es latina: Kokoro `ef_dora`, `lang es-419`, velocidad 1.05.

**No uses** `videos/skool-reels` (3D antiguo con pedestales) **ni** `videos/skool-reels-v2` (tarjetas planas): al usuario no le gustaron.

## Pasos de cada ejecución
1. **Repo**
   - `git fetch origin claude/gracious-mendel-5qe502 && git checkout claude/gracious-mendel-5qe502 && git pull --no-edit`.
   - Trabaja en `videos/skool-reels-3d`.
2. **Qué toca**
   - Ejecuta `python3 tools/siguiente.py`: te da el módulo, el subtema y el ángulo de venta.
   - Mira `estado.json` → `historial` y `specs/` para no repetir ganchos.
3. **Investiga** el subtema en la web. Usa datos actuales y verificables, sin promesas de ingresos.
4. **Escribe `specs/<id>.json`** tomando como modelo `specs/0003.json`:
   - 6–8 líneas y 32–40 s.
   - **Línea 1 = gancho:** escena `movil` con una pregunta en la pantalla (`"Línea 1 / LÍNEA 2"`; la parte tras `/` sale en amarillo), `emoji`, `toque` (segundo del toque) y `corazones: true`.
   - **Escenas disponibles:**
     - `movil`: `pantalla` {titulo, emoji, color, vistas, brillo}, `toque`, `corazones`, `etiquetas`.
     - `moviles`: `pantallas` [3 × {titulo, emoji, color, vistas: 0}].
     - `ventana`: `pestanas`, `mensaje`, `respuesta` [líneas].
     - `tiendas`: `negocios` [3–5], `destacar` (índice).
     - `comparacion`: `izq`/`der` {t, titulo, emoji, color}, `ganador`.
     - `flujo`: `nodos` [{emoji, t} × 3–4].
     - `tokens`: `frase` [4–6 palabras cortas] y `opciones` [{t, p} × 3]; la opción de mayor `p` vuela al hueco. Úsala para explicar cómo "piensa" o decide algo (IA, prompts, pujas, algoritmos).
     - `cta`.
   - No repitas el mismo tipo dos veces seguidas.
   - **Última línea:** escena `cta`. La voz invita a la comunidad Imperio IA en Skool, dice qué se aprende allí del tema y termina con "Únete hoy: toca el botón de abajo".
   - **Pronunciación:** en `pronunciacion`, escribe cómo se dicen las siglas y los anglicismos ("API" → "a pi", "Skool" → "skul", "IA" → "i a"…).
   - **Destacar:** en `destacar`, pon las palabras clave que llevan la caja azul.
5. **Produce**
   - Ejecuta `cp specs/<id>.json public/spec.json`.
   - Ejecuta `bash tools/producir.sh preparar`: npm ci, Kokoro, voz y sonido.
   - Haz stills con un fotograma por escena (`bash tools/stills.sh <frames>`) y revisa `out/tira.jpg`. Busca objetos cortados por los bordes, textos que no se leen y solapes con los subtítulos. Corrige y repite.
   - Ejecuta `bash tools/producir.sh render` en segundo plano y espera la notificación; nunca uses sleep.
6. **Entrega**
   - Envía `out/reel_<id>.mp4` con SendUserFile (status proactive).
   - Añade un copy: 2–3 líneas, CTA a la comunidad Imperio IA (US$25/mes en Skool, publicidads.com.co) y 5 hashtags.
7. **Guarda el estado**
   - Ejecuta `python3 tools/siguiente.py --avanzar`.
   - Haz commit de `specs/<id>.json`, `estado.json` y `public/` (sin `out/`).
   - Haz push a `claude/gracious-mendel-5qe502`. No abras pull requests.

Si algo bloquea la producción, no avances `estado.json` y explica el bloqueo.
Datos de marca y comunidad: `temario.json` → `marca` y `comunidad`.

## Calidad gráfica v3 (no quitar)
Todas las escenas comparten `src/scenes/Stage.tsx`:
- piso espejo real (`Reflector`), un velo con rejilla neón y una sombra de contacto;
- haces de luz volumétricos, bokeh lejano y polvo en suspensión.

En `Kit.tsx`:
- celular extruido con biselado y esquinas redondeadas reales, y bisel negro;
- reflejo diagonal que barre el cristal;
- luz principal spot con sombra suave, y contraluces azul y morado.

En el postproceso de `Video.tsx`: N8AO (oclusión ambiental), Bloom, aberración cromática sutil y destello de luz en cada corte.

Antes de renderizar, revisa con `stills`:
- que nada quede por debajo del piso (y < −1.55), salvo entradas de menos de 0,3 s;
- que nada se corte por los lados.

## Voz con ElevenLabs (opcional, mínimo gasto)
1. Arma el texto con las líneas del guion, aplicando `pronunciacion`.
2. Genera con `creative_generate_speech` así:
   - `model_id` `eleven_flash_v2_5`: es el más barato, unos 310 créditos por 40 s.
   - `generations_count` 1.
   - Voz `jTXAEv4RIGK9R4kfx1by` ("Fernanda – Conversacional", colombiana).
3. Descarga el resultado:
   - Usa el `fallback_download_url` (storage.googleapis.com) y guárdalo como `public/voz_el.mp3`.
   - El host elevenlabsusercontent.com está bloqueado.
4. Guarda los tiempos `words[].start/end` como `[[start,end],…]` en `public/el_words.json`.
5. Ejecuta `python3 tools/voz_eleven.py && python3 tools/sonido.py` y luego `bash tools/producir.sh render`.
