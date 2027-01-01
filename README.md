# Bingo Gdańsk ✈️

Bingo, retos y preguntas para el viaje de la tripulación Gutiérrez–Martín de Málaga a Gdańsk.

**Web:** https://itsnazaretdev.github.io/bingo-gdansk/

- Web estática en GitHub Pages, instalable en el móvil (PWA) y usable sin conexión.
- Progreso compartido entre móviles con Supabase (opcional: sin configurar, guarda en cada móvil).
- Auditoría de accesibilidad y seguridad: [AUDITORIA.md](AUDITORIA.md).

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Estructura de la página |
| `styles.css` | Estilos |
| `app.js` | Lógica del bingo, los retos y las preguntas |
| `sync.js` | Sincronización con Supabase |
| `config.js` | URL y clave pública de Supabase |
| `sw.js` | Copia sin conexión (subir la versión `CACHE` en cada cambio) |
| `supabase/setup.sql` | Tablas, reglas de seguridad y funciones |
| `vendor/`, `fonts/`, `img/` | Librería de Supabase, fuentes y fotos (Wikimedia Commons) |

## Configurar Supabase

1. Crear un proyecto en [supabase.com](https://supabase.com) (región Europa).
2. **SQL Editor:** pegar y ejecutar `supabase/setup.sql` (ya incluye `002_trivia_por_persona.sql`).
3. **SQL Editor:** ejecutar el *seed* con el código de vuelo (se guarda aparte y no se sube a GitHub).
4. **Authentication › Sign In / Providers:** activar **Allow anonymous sign-ins**.
5. **Project Settings › API:** copiar la *Project URL* y la clave pública en `config.js`.
6. Poner el código de vuelo en `flightCode` de `config.js`: cada móvil entra solo en el viaje.

## Tests

```bash
cd tests
npm install
npm test                                   # 23 tests sin conexión
npm run test:sync                          # 6 tests contra Supabase
```

Usan el Chrome instalado (cambiar la ruta con `CHROME_PATH` si hace falta).
