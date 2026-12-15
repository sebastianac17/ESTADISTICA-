# ⚠️ Formato retirado. La serie se produce en ../skool-reels-v2 (ver su TAREA.md).

# Skool Reels: serie automática de la comunidad

Cada video se define con un JSON (`specs/NNNN.json`). El motor genera:
- la voz (Kokoro em_alex);
- el sonido y la música procedurales;
- el 3D (Remotion + Three.js, misma línea gráfica del reel del flan: azul noche, dorado y caramelo, mármol negro y bokeh);
- los subtítulos karaoke y un CTA final hacia la comunidad.

## Rotación (`tools/siguiente.py`)
- Los módulos van en este orden: Anuncios → Automatizaciones → Web → Programación → IA → Skills → Prompts → (otra vez Anuncios…).
- Video n: módulo `n % 7`, ronda `r = n // 7`, subtema `temas[r % len]` y ángulo de venta `angulos[(r + n) % 10]`.
- Cada ronda trae el siguiente subtema de cada módulo (CBO → ABO → públicos personalizados → similares…) con un ángulo distinto. Cuando un módulo agota sus subtemas, vuelve a empezar con ángulos nuevos.
- Archivos de configuración:
  - `temario.json`: módulos, subtemas, ángulos y datos de la comunidad (nombre, textos del CTA). Edítalo para añadir temas.
  - `estado.json`: contador y el historial de videos hechos.

## Producir un video
```bash
python3 tools/siguiente.py                  # qué toca
# escribir specs/<id>.json  (ver formato abajo) y copiarlo:
cp specs/<id>.json public/spec.json
bash tools/producir.sh preparar             # npm ci + Kokoro + voz + sonido
bash tools/producir.sh stills               # QA: out/tira.jpg (un fotograma por escena)
bash tools/producir.sh render               # out/reel_<id>.mp4 + out/portada_<id>.jpg
python3 tools/siguiente.py --avanzar        # registrar y pasar al siguiente
```
- `out/` no se sube al repo (los MP4 pesan); se suben `specs/`, `estado.json` y el código.
- El render tarda unos 15–25 min en CPU.

## Formato del spec
```json
{
 "id": "0000", "modulo": "Anuncios", "tema": "…", "angulo": "dolor", "voz": "em_alex",
 "titulo": { "kicker": "ANUNCIOS EN META", "main": "¿Qué es CBO?" },
 "destacar": ["CBO", "Meta", "dinero"],
 "pronunciacion": { "CBO": "ce be o", "Skool": "skul" },
 "lineas": [ { "texto": "…", "escena": { "tipo": "…" }, "chip": { "big": "…", "small": "…" } } ]
}
```
Campos:
- `titulo`: el gancho visual (1–3 palabras en `main`).
- `destacar`: palabras que se pintan de dorado en los subtítulos.
- `pronunciacion`: cómo debe leer la voz siglas y anglicismos.
- `chip` es opcional; la línea 1 no lleva chip porque muestra el título.

Reglas de guion (para que se vea y suene bien):
- Entre 5 y 7 líneas y unos 30–40 s en total. Cada línea dura entre 6 y 22 palabras y tiene una escena.
- **Línea 1** = gancho: una pregunta o afirmación de dolor o curiosidad según el ángulo, con escena `icono`.
- **Última línea** = CTA obligatorio, escena `{"tipo":"cta"}`. Debe nombrar la comunidad de Skool y lo que se aprende allí sobre el tema, y terminar invitando a unirse ("Únete hoy, el link está en la bio").
- Un dato o idea por línea, sin promesas de ingresos garantizados, con datos verificables y actualizados (nombres actuales de las plataformas).
- Varía los tipos de escena; no repitas el mismo dos veces seguidas.

### Tipos de escena
| tipo | campos | uso |
|---|---|---|
| `icono` | `icono`, `titulo?` (texto en pantallas), `etiquetas?` [≤4 textos cortos que orbitan], `evento?:"giro"` | gancho, concepto |
| `flujo` | `nodos` [2–5 textos ≤14 car.], `forma` `arbol`/`linea`, `iconos?` [uno por nodo], `reparto?` [% por hijo] | procesos, estructuras, automatizaciones |
| `barras` | `barras` [{t, v}] (2–4), `unidad?` | comparar números (la mayor se pinta dorada) |
| `capas` | `capas` [3–5 textos] | pilas, partes de un prompt, stack web |
| `audiencia` | `modo` `seleccion`/`similar`, `etiqueta?`, `etiqueta2?` | públicos, segmentación |
| `comparacion` | `izq` y `der` {icono, t, titulo?}, `ganador?` `izq`/`der` | X vs Y |
| `cta` | (nada) | siempre la última |

Iconos 3D disponibles: `telefono`, `robot`, `navegador`, `codigo`, `chip`, `megafono`, `engranaje`, `cohete`, `diana`, `moneda`, `chat`, `prompt`, `rayo`, `embudo`, `usuarios`, `grafica`, `candado`, `carpeta`.
- `telefono`, `navegador`, `codigo`, `chat` y `prompt` tienen pantalla, y `titulo` escribe en ella.

## Comprobación de calidad
1. `out/tira.jpg`: textos legibles, nada cortado, objetos dentro del cuadro.
2. `ffprobe`: 1080x1920, 30 fps, yuv420p, AAC. La mezcla sale a −14 LUFS.

## Marca (branding)
- `temario.json` → `marca` define `nombre`, `handle`, `slogan` y `colores`. Los colores sustituyen la paleta de todo el 3D y de los rótulos.
- Si existe `public/marca/logo.png` (cuadrado), se usa como sello en lugar del monograma.
- Cada video muestra un sello de marca fijo arriba a la izquierda y la firma "POR <MARCA> · <SLOGAN>" en el CTA.
- La imagen lleva bloom, viñeta, gradación de color y fugas de luz con los colores de la marca.
