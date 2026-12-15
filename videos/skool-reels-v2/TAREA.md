# Serie de reels de la comunidad de Skool: formato v2

Formato visual de la serie (desde el video 0003): estilo de la skill **becario-reels**.
- Escenas tipo app: fichas, listas, pasos, comparación, móvil, chat con IA y CTA.
- Tipografía cinética y subtítulos palabra a palabra con las palabras clave resaltadas.
- Fondo oscuro premium con acento dorado.
- Voz latina, cálida y empática: Kokoro `ef_dora` con `lang="es-419"` (seseo latinoamericano).
- **No vuelvas al formato 3D de `videos/skool-reels`**: al usuario no le gustó.

Responde y escribe todo en español.

## Pasos de cada ejecución

1. **Repo**
   - `git fetch origin claude/gracious-mendel-5qe502 && git checkout claude/gracious-mendel-5qe502 && git pull --no-edit`.
   - Trabaja en `videos/skool-reels-v2`.
2. **Qué toca**
   - Ejecuta `python3 tools/siguiente.py`: te da el módulo, el subtema y el ángulo de venta (con su guía).
   - Mira `estado.json` → `historial` y los `planes/*.json` anteriores para no repetir ganchos ni estructuras.
3. **Investiga** el subtema en la web.
   - Usa datos actuales y verificables, con los nombres vigentes de las plataformas.
   - Sin cifras inventadas ni promesas de ingresos.
4. **Guion y plan.** Lee `docs/guion.md` y `docs/escenas.md` (catálogo de escenas, límites de letras y momentos `en`). Luego escribe `src/datos/plan.json` desde cero, tomando como modelo `planes/0002.json`:
   - **Duración y frases:** 10–13 frases cortas (6–14 palabras), 35–45 s.
   - **Gancho:** la primera frase es una escena `titular`, sin subtítulos, en líneas de ≤14 letras partidas con `/`, según el ángulo de venta.
   - **Historia:** dolor o curiosidad → concepto → cómo funciona → objeción → solución → CTA.
   - **Escenas:** varía el tipo de escena y no repitas el mismo tipo dos veces seguidas.
   - **Entradas:** usa `"entrada": "semitono"` 2 veces.
   - **Estilo:** `"estilo": { "base": "noche", "colores": { "acento": "#F5C95C", "acentoTexto": "#0B0F1F" } }`.
   - **Pronunciación:** en `voz`, escribe cómo se pronuncian las siglas y los anglicismos ("Skool" → "Skul", "landing" → "lánding", "CBO" → "ce be o", "API" → "a pe i").
   - **Última frase:** escena `cta` con `"verbo": "Únete a mi"`, `"palabra": "COMUNIDAD"` y un texto que diga lo que se aprende en la comunidad de Skool sobre el tema, más "link en la bio". La voz termina en "Únete a mi comunidad de Skool… Link en la bio".
   - **Portada:** `portada` con un título fuerte de 2 líneas cortas.
5. **Produce**
   - Ejecuta `bash tools/producir.sh preparar`: instala, genera la voz, la alinea y hace el resumen. Corrige todos los PROBLEMAS y casi todos los AVISOS. Si cambias algún `texto`, vuelve a ejecutar `preparar`.
   - Ejecuta `bash tools/producir.sh revisar` y abre `salida/hoja.png`. Mira a tamaño completo los fotogramas que te generen dudas (`node render.mjs foto <segundo>`). Corrige textos cortados o solapados.
   - Ejecuta `bash tools/producir.sh video` en segundo plano y espera la notificación; nunca uses sleep. Si ritmo.py avisa de huecos, añade momentos `en` y vuelve a renderizar.
6. **Entrega**
   - Envía `salida/reel_<id>.mp4` y `salida/portada_<id>.png` al usuario con SendUserFile (status proactive).
   - Añade un copy para Instagram/TikTok: 2–3 líneas, CTA a la comunidad y 5 hashtags.
7. **Guarda el estado**
   - Ejecuta `python3 tools/siguiente.py --avanzar`.
   - Haz commit de `planes/<id>.json`, `src/datos/` y `estado.json`. No subas `salida/`.
   - Haz push a `claude/gracious-mendel-5qe502`; si lo rechaza, `git pull --no-edit` y push otra vez.
   - No abras pull requests.

Si algo bloquea la producción, no avances `estado.json` y explica el bloqueo concreto.
