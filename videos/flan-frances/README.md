# La historia del flan francés — reel 3D 9:16

Explicativo 3D viral (≈43 s, 1080×1920, 30 fps) hecho 100 % con código: Remotion + Three.js (@remotion/three) + audio procedural.

## Identidad visual
- Paleta "pâtisserie": crema `#fff4dc`, caramelo `#e39a3b`, oro `#f3c766`, azul París `#2a4ea8`.
- Tipografía: Playfair Display (títulos, itálica) + Montserrat (subtítulos karaoke y fichas).
- Recursos de retención: título en el gancho, subtítulos palabra por palabra, fichas de datos, cadena etimológica, año que cuenta hasta 1815, checklist de ingredientes, línea de tiempo persistente (ROMA · S. XIV · 1815 · HOY), etiquetas del corte.

## Escenas
| # | Tiempo | Escena |
|---|---|---|
| 1 | 0–5.2 s | Gancho: el flan cae y tiembla sobre mármol negro; «pastel plano» |
| 2 | 5.2–10.35 | Roma: huevo, leche y miel en cuenco de terracota sobre brasero |
| 3 | 10.35–15.05 | Edad Media: flaons planos a la luz de velas; FLADO → FLAON → FLAN |
| 4 | 15.05–21.45 | Le Viandier (s. XIV): manuscrito, páginas, Cuaresma sin carne |
| 5 | 21.45–26.95 | 1815: cocina de Carême, libro *Le Pâtissier royal parisien* |
| 6 | 26.95–33.3 | Rayos X de la fórmula: masa, leche, huevo, azúcar, vainilla, almidón, horno y corte |
| 7 | 33.3–37.9 | París hoy: boulangerie con fila de gente |
| 8 | 37.9–fin | Corte con etiquetas y CTA |

## Datos y fuentes
- Origen romano (huevos, leche, miel); término francés antiguo *flaon*, del franco *\*flado* («pastel plano»).
- *Le Viandier* (atribuido a Taillevent, s. XIV) incluye «flanes o tartas en Cuaresma».
- Carême, *Le Pâtissier royal parisien* (1815), citado como primera mención del flan parisino (fuentes secundarias).

## Producción
```bash
python3 tools/voz.py        # Kokoro (em_alex) -> public/voz.wav + public/words.json
python3 tools/sonido.py     # música y efectos -> public/mix.wav
bash tools/stills.sh 30 222 # fotogramas de prueba -> out/tira.jpg
npx remotion render src/index.ts FlanFrances out/flan_mudo.mp4 --muted --gl=swangle --concurrency=3
ffmpeg -i out/flan_mudo.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 19 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5 -c:a aac -b:a 192k -movflags +faststart -shortest out/flan_frances_FINAL.mp4
```
Para usar una voz propia o de ElevenLabs: guarda el audio como `public/voz.wav`, ajusta `public/words.json` y vuelve a correr `tools/sonido.py`.
