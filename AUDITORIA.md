# Auditoría de accesibilidad y seguridad — Bingo Gdańsk

Fecha: 1 de enero de 2027. Revisión de todo el código de la app (HTML, CSS, JS y service worker) y de la configuración de GitHub Pages.

Leyenda: ✅ arreglado · 🟡 pendiente o aceptado

## Accesibilidad (WCAG 2.2, nivel AA)

| # | Problema | Criterio WCAG | Estado | Cómo se arregló |
|---|---|---|---|---|
| A1 | Al marcar una casilla, un reto o una respuesta se perdía el foco del teclado y del lector de pantalla | 2.4.3 Orden del foco | ✅ | Tras redibujar, el foco vuelve al mismo botón. En preguntas salta a la explicación de la respuesta |
| A2 | «¡Línea!», «¡BINGO!», la pista y el marcador no se anunciaban | 4.1.3 Mensajes de estado | ✅ | `role="status"` y `aria-live="polite"` en aviso, panel de pista, marcador y estado de sincronización |
| A3 | Letra de 10 px en el billete | 1.4.4 Cambio de tamaño del texto (buena práctica para mayores) | ✅ | Mínimo de 12–13 px en todas las etiquetas |
| A4 | Puntos del carrusel de 8 px, imposibles de pulsar | 2.5.8 Tamaño del objetivo | ✅ | Zona táctil de 32 px. El resto de botones tiene 44–56 px |
| A5 | Marco de foco amarillo sobre fondo claro (1,5:1) | 1.4.11 Contraste no textual | ✅ | Token `--focus`: azul marino en modo claro y amarillo en oscuro (más de 3:1) |
| A6 | La página no tenía título principal | 1.3.1 Información y relaciones | ✅ | `<h1>Gdańsk</h1>` y un `h2` oculto en cada sección |
| A7 | Pestañas sin conexión con su contenido y sin manejo por flechas | 4.1.2 Nombre, función, valor | ✅ | `aria-controls`, `role="tabpanel"`, foco itinerante y flechas, Inicio y Fin |
| A8 | Carrusel de billetes inaccesible con teclado | 2.1.1 Teclado | ✅ | Región enfocable con flechas izquierda y derecha, y nombre de cada billete |
| A9 | «Empezar de cero» no movía el foco a la confirmación | 2.4.3 Orden del foco | ✅ | El foco va a «Cancelar» y luego vuelve al botón |
| A10 | Preguntas ya respondidas con `disabled` (se salían del orden del teclado) | 4.1.2 | ✅ | `aria-disabled` y etiquetas «(correcta)» y «(tu respuesta)» |
| A11 | Sin regiones principales | 1.3.1 | ✅ | `header`, `main`, `nav` y `footer` |
| A12 | Emojis del menú leídos en voz alta | 1.1.1 Contenido no textual | ✅ | `aria-hidden` en los emojis; se lee solo el texto |
| A13 | Formulario de código de vuelo | 3.3.1 y 3.3.2 Identificación de errores, etiquetas | ✅ | `label`, `aria-invalid`, error con `role="alert"` |
| — | Se respeta «reducir movimiento», idioma `es`, texto alternativo en la portada y contraste AA en claro y oscuro | | ✅ | Ya estaba bien |

## Seguridad y privacidad

| # | Problema | Riesgo | Estado | Cómo se arregló |
|---|---|---|---|---|
| S1 | Nombres completos de la familia públicos en la web y en GitHub | Medio | 🟡 Aceptado | La familia decidió dejarlos |
| S2 | Google Fonts mandaba la IP de cada visitante a Google (RGPD) | Medio | ✅ | Fuentes alojadas en `fonts/`; ya no se conecta a Google |
| S3 | Sin política de seguridad de contenidos | Bajo | ✅ | CSP con `<meta>`: solo scripts, estilos y fuentes propios; conexiones solo a Supabase; sin `unsafe-inline` ni `eval`. Todo el JS y el CSS van en archivos aparte |
| S4 | Los datos guardados no se validaban al cargar | Bajo | ✅ | `clean()` valida lo que llega del móvil y del servidor (tipos y rangos) |
| S5 | El service worker guardaba también errores y peticiones externas | Bajo | ✅ | Solo guarda respuestas correctas de la propia web |
| S6 | HTML insertado con `innerHTML` | Bajo | ✅ | Se crean los elementos con `textContent`; no queda ningún `innerHTML` con datos |
| S7 | Librerías de terceros | Bajo | ✅ | `supabase-js` 2.45.4 alojada en `vendor/`, con versión fija |

## Sincronización (Supabase)

- **Acceso:** cada móvil entra sin registrarse (usuario anónimo de Supabase). Para ver o cambiar los datos hay que **unirse al viaje con el código de vuelo**.
- **El código no se guarda en la base de datos:** solo su huella SHA-256. El código está en `config.js` para que la app entre sola (ver R10).
- **Seguridad por filas (RLS):** solo los miembros del viaje leen su progreso. No se pueden listar otros viajes.
- **Cambios solo con funciones:** el progreso se modifica únicamente con funciones que comprueban que eres miembro y validan los valores (casilla 0–8, reto 0–4, respuesta 0–2). No hay escritura directa en las tablas.
- **Límites de tamaño:** las tablas no admiten más de 9 casillas, 5 retos ni un JSON grande, así que no se pueden usar como almacén de otras cosas.
- **La clave pública de `config.js` se puede ver:** es la clave anónima de Supabase y está pensada para ir en el navegador. La protección la ponen las reglas anteriores.

### Pendiente o recomendado

- 🟡 Activar **CAPTCHA** para los accesos anónimos si la app se difunde más allá de la familia (Supabase › Authentication › Attack Protection).
- 🟡 Supabase gratis **pausa el proyecto tras 7 días sin uso**. Hay que abrir la app alguna vez la semana antes del viaje, o reactivarlo desde el panel de Supabase.
- 🟡 **Fotos:** el almacenamiento y sus reglas ya están en `supabase/setup.sql`, pero la interfaz queda como mejora posterior.

## Segunda revisión (con la sincronización ya funcionando)

| # | Hallazgo | Tipo | Estado | Arreglo |
|---|---|---|---|---|
| R1 | El menú fijo de abajo podía tapar el elemento con foco | A11y · WCAG 2.4.11 Foco no oculto | ✅ | `scroll-padding-bottom` del alto del menú |
| R2 | El aviso flotante se mostraba y ocultaba con `hidden`, y los lectores no siempre lo leían | A11y · 4.1.3 | ✅ | Queda siempre en la página como región en vivo; vacío cuando no hay aviso |
| R3 | Cada casilla «describía» el título del panel, que cambia | A11y · 1.3.1 | ✅ | Quitado `aria-describedby` |
| R4 | «Cabin crew» y «Jump seat» se leían con pronunciación española | A11y · 3.1.2 Idioma de las partes | ✅ | `lang="en"` en esas palabras |
| R5 | Billetes como `<article role="group">` (rol no permitido) | A11y · detectado por axe-core | ✅ | Cambiados a `<div role="group">` |
| R6 | Billetes, puntos del carrusel y pie fuera de las regiones principales | A11y · detectado por axe-core | ✅ | Dentro de `<main>` y `<footer>` |
| R7 | La CSP permitía conectar con cualquier proyecto `*.supabase.co` | Seguridad | ✅ | Limitada al proyecto `rlsohacgtnwuedrsywfx` |
| R8 | El proyecto se creó sin «Grant API access automatically» | Seguridad | ✅ | Permisos mínimos explícitos en `setup.sql` |
| R9 | Accesos anónimos sin CAPTCHA | Seguridad | 🟡 | Riesgo bajo (solo crea usuarios vacíos). Recomendado si la app se difunde |
| R10 | El código de vuelo está en `config.js`, que es público, para que los tres móviles entren solos sin escribir nada | Seguridad | 🟡 Aceptado | Decisión de la familia: la app es solo para ellos tres. Quien lea el código de GitHub podría entrar y marcar casillas, pero no ver ni tocar nada más (las reglas siguen impidiendo escrituras directas y valores inventados). Si hiciera falta, se cambia el código creando otro viaje |

## Tests automáticos

En `tests/` (Node + Chrome + axe-core). **35 tests, todos pasan** (1 de enero de 2027).

- `npm test` → 29 tests sin conexión: funcionamiento (preguntas distintas por tripulante, billetes enteros al deslizar, deslizar para actualizar sin recargar, menú fijo abajo, bienvenida e impresión de billetes, respuestas por tripulante, respuestas que no se pierden al sincronizar, bingo, líneas, retos, preguntas, reinicio, guardado), accesibilidad (axe-core WCAG 2.2 AA en claro y oscuro, teclado, foco, tamaño táctil, sin scroll horizontal) y seguridad (datos corruptos, CSP activa, nada de terceros, sin `innerHTML`, `eval` ni claves secretas).
- `npm run test:sync` → 6 tests contra Supabase: sin unirse no se ve nada, código falso rechazado, escritura directa bloqueada, valores inventados rechazados, no se tocan otros viajes, dos móviles sincronizados en tiempo real y recuperación si la sesión deja de ser válida.

## Tercera revisión: tripulante y trivia por persona

| # | Hallazgo | Tipo | Estado | Arreglo |
|---|---|---|---|---|
| T1 | Las respuestas se borraban si el servidor aún no las aceptaba | Fallo | ✅ | Los cambios pendientes se aplican encima de lo que llega del servidor y se reintentan. Test de regresión |
| T2 | Bienvenida a pantalla completa | A11y | ✅ | `role="dialog"` y `aria-modal`, resto de la app `inert`, foco en cada título y revisada con axe-core |
| T3 | Animación de impresión | A11y · 2.3.3 | ✅ | Con «reducir movimiento» los billetes aparecen sin animación |
| T4 | `answer_quiz_by` | Seguridad | ✅ | Solo admite a adrian, antonio o mari, preguntas 0–4 y opciones 0–2. Una respuesta dada no se puede cambiar |
| T5 | Límite de accesos anónimos de Supabase agotado por los tests | Operación | ✅ | Los tests usan una sola sesión; límite subido en Supabase |
| T6 | El menú inferior se quedaba a media pantalla en iPhone (barra de Safari) | Fallo | ✅ | Estructura de app: el contenido hace scroll dentro de su zona y el menú es la parte fija de abajo (sin `position: fixed`) |
| T7 | Deslizar para recargar hacía una recarga completa, con salto | Experiencia | ✅ | Ahora solo pide los datos nuevos y redibuja lo que ha cambiado. La recarga completa queda en «Más opciones» (alternativa al gesto, WCAG 2.5.1) |
