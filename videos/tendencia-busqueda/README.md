# Reel 3D · «La búsqueda ya no empieza en Google»

Primer video del formato **3D Motion Graphics cinematográfico** (vertical 9:16, 1080×1920, 30 fps, ~27 s) para la marca. Está hecho 100 % con código (Remotion + Three.js): no usa footage ni assets de terceros, así que cada pieza nueva se hace cambiando el guion y las escenas.

## 1. El formato
- **Hook físico en menos de 1,5 s**: un objeto 3D hace algo (la lupa cromada se rompe en fragmentos de cristal) mientras aparece un titular-pregunta grande.
- **Un cambio visual cada 1–3 s**: la cámara, la escala o el "mundo" cambian. Lupa → túnel de videos → gráfico 3D → teléfono → tarjeta de marca.
- **Look premium**: materiales PBR (cromo, cristal iridiscente, laca brillante), iluminación de 3 puntos con contraluces de color (coral y violeta), reflejos de entorno, bokeh, polvo en suspensión, grano y viñeta.
- **Tipografía de reel**: titular Montserrat 900 en la zona superior y subtítulos tipo karaoke en la zona media. Las palabras clave van en dorado (#FFD23F).
- **Dato verificable + payoff con la marca + pregunta final** para provocar comentarios.

## 2. Skills instaladas y para qué sirve cada una
| Skill | Para qué usarla | Cuándo |
|---|---|---|
| **viral-3d-code** ✅ (usada aquí) | Reels 3D cinematográficos con código (Remotion + Three.js) | Explainers 3D, datos, tendencias, productos estilizados |
| **anuncios-ganadores** | Analiza un anuncio ganador y arma el kit para recrearlo con tu marca (guion, subtítulos, storyboard, prompts de B-roll) | Pásale el MP4 o una grabación de pantalla del reel de referencia |
| **hyperframes-video** | Videos en HTML+GSAP (Apache 2.0, sin límite de licencia por tamaño de empresa) | Si la agencia tiene 4 o más personas y no compra licencia de Remotion |
| **video-shotcraft** | Video de producto con capturas reales de una web y movimientos de cámara 2.5D | Promos de landing pages o SaaS de clientes |
| **becario-reels** | Reels animados rápidos (guion, voz, subtítulos, portada) | Volumen diario, menos 3D |
| **anuncios-ugc-new** | Anuncios UGC con persona IA hablando a cámara | Conversión y testimonios |

## 3. Storyboard
| Toma | Frames | Voz | Visual | Sonido |
|---|---|---|---|---|
| A Hook | 0–96 | "¿Tu cliente todavía te busca en Google?" | Barra de búsqueda escribiéndose; la lupa cromada embiste y su cristal estalla (f38); "Google" se tacha | Riser → crack de cristal + golpe grave |
| B Video | 96–201 | "Cada vez más personas buscan en video." | Espiral de 30 tarjetas de video verticales; la cámara sube orbitando | Whoosh + entra el beat |
| C Dato | 201–496 | "En 2026, el 49 % … usó TikTok como buscador. En 2024 era el 41." | Barras 3D con contador; la cámara sube con la barra de 49 % y luego abre a plano general; "+8 pts" | Golpes graves en cada barra |
| D Razón | 496–616 | "¿La razón principal? El formato de video corto." | Teléfono cromado que cae y rebota con onda expansiva; las tarjetas entran a la pantalla | Golpe al caer |
| E Payoff | 616–815 | "Si tu marca no aparece en video, no aparece en la búsqueda. ¿Tu marca ya está ahí?" | Resultados de búsqueda en video; sale la tarjeta dorada "TU MARCA · 1er resultado" con un anillo de partículas | Ping + fade out |

**Fuente del dato:** encuesta de consumidores de Adobe Express (2026): 49 % usó TikTok como buscador, frente a 41 % en 2024. Las cifras son autodeclaradas. Antes de pautar, conviene revisar el informe original.

## 4. Cómo producir la siguiente pieza
```bash
npm install
# 1) editar guion.json (voz, subtítulos y duración mínima por escena)
python3 tools/voz.py guion.json public/      # voz Kokoro (gratis, local) + public/timeline.json
python3 tools/sonido.py guion.json public/   # diseño sonoro + mezcla -> public/audio.wav
# 2) vista previa interactiva
npx remotion studio src/index.ts
# 3) render (servidor sin GPU: --gl=swangle; con GPU: --gl=angle o egl)
npx remotion render src/index.ts Tendencia out/tendencia_busqueda_3d.mp4 --gl=swangle --concurrency=4 --crf=17
bash tools/qa.sh out/tendencia_busqueda_3d.mp4
```
- **Marca**: cambia "TU MARCA" en `src/lib/textures.ts` (`brandCard`) y la paleta en `src/lib/core.ts` (`PAL`).
- **Voz**: `voz_kokoro` en `guion.json` (`em_alex`, `ef_dora`, `em_santa`), o reemplaza `public/voz.wav` por una locución grabada o hecha con ElevenLabs.
- **Licencia**: Remotion es gratis para personas y empresas de hasta 3 personas. Con 4 o más hace falta licencia, o hacer el reel con hyperframes-video.
