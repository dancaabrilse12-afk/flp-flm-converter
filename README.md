# FLP → FLM Converter V5
Todo ocurre en el navegador; nada se sube.

- Usar: abrir `index.html`, o generar un único archivo con `npm run build`.
- Probar: `npm test` (sin dependencias).
- Publicar: subir a la rama `main` de GitHub y activar Pages con "GitHub Actions".

## Estructura
- `src/core` binario, conversión, ZIP
- `src/flp` lector · `src/model` canción, equivalencias, notas
- `src/flm` escritor · `src/audio` WAV, DWP, samples
- `src/downgrade` · `src/ui` interfaz e idiomas
- `tools` build e inspector FLM · `tests` · `docs`

## Licencia
El downgrader adapta reglas de FLPKit (LexonBlackzz), GPL-3.0-or-later. Si publicas el proyecto completo, distribúyelo bajo GPL-3.0-or-later e incluye el texto de la licencia.
