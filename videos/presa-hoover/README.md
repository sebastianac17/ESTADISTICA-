# Reel 3D · «Cómo escondieron un río dentro de una montaña» (Presa Hoover)

Explicativo 3D de ingeniería e historia, vertical 1080×1920, 30 fps, 47 s. Está hecho 100 % con código (Remotion + Three.js) a partir del formato de referencia: un mundo 3D continuo, una cámara que vuela, diagramas encima y subtítulos karaoke arriba.

## Datos (U.S. Bureau of Reclamation)
- 4 túneles de desvío, 2 en cada pared del cañón, de unos 15 m de diámetro ya revestidos (≈ 56 ft de excavación y 50 ft terminados).
- El río se desvió en noviembre de 1932 y corrió casi dos años por los túneles.
- Los túneles se perforaron con "jumbos": plataformas de taladros montadas sobre camiones.
- La presa mide 221 m (726 ft). Al terminarla taparon los túneles con concreto: los interiores a 1/3 de su largo y los exteriores a la mitad. Así se formó el lago Mead.

## Estructura (tiempos exactos amarrados a la voz)
| s | Toma | Visual |
|---|---|---|
| 0–5,5 | Gancho | Vuelo rasante sobre el río dentro del cañón |
| 5,5–9,3 | ¿Cómo? | La cámara sube; los túneles se dibujan en rayos X a través de la roca |
| 9,3–13 | 4 túneles | Vista aérea con marcadores 1–4; cada pared se resalta |
| 13–18,4 | 15 m | Entrada por el portal; dentro del túnel, edificio de 5 pisos para dar escala |
| 18,4–23 | Dinamita | Frente de roca con cargas, explosión con escombros; llega el jumbo de taladros |
| 23–29,6 | Nov 1932 | Caballete con camiones volcando roca; el río entra a los túneles |
| 29,6–33,8 | 2 años | Cauce seco con obreros; flujo animado dentro de los túneles |
| 33,8–39 | 221 m | La presa sube por columnas; cota de 221 m |
| 39–43,6 | Lago | Tapones en los túneles; sube el lago Mead |
| 43,6–47,4 | Cierre | Aéreo de dron sobre la presa y el lago + "Sígueme" |

## Producir / editar
```bash
npm install
python3 tools/voz_kokoro.py      # voz de respaldo alineada (si no hay public/voz.mp3)
python3 tools/sonido.py          # efectos + música (+ voz) -> public/fondo.wav / public/mix.wav
npx remotion studio src/index.ts # vista previa
npx remotion render src/index.ts PresaHoover out/video_mudo.mp4 --muted --gl=swangle --concurrency=3
ffmpeg -i out/video_mudo.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/final.mp4
```
- **Voz de ElevenLabs**: guarda la toma como `public/voz.mp3`. Es la toma 1 de "Alejandro Durán – Clear Narrator", en el flow "Reel 3D – Presa Hoover (voz)". Después corre `tools/sonido.py` y el paso de ffmpeg. No hace falta volver a renderizar porque los tiempos ya son los de esa toma.
- Subtítulos: `public/words.json` (tiempos por palabra). Fichas de datos: `src/Video.tsx`. Cámara: `src/camera.ts`. Mundo: `src/World.tsx` y `src/world/`.
