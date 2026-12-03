# Plan para poner GovStocks en internet

Preparado el 27-11-2026. Hoy la app funciona solo en tu PC. Este plan explica qué cambiar, en qué orden y qué decisiones te tocan a ti.

## La idea en una frase

Hoy, **cada navegador** descarga y lee todos los informes. En la versión pública lo hará **un proceso automático en el servidor**, que guardará los resultados ya preparados. La página solo tendrá que leerlos.

```
HOY                                      VERSIÓN PÚBLICA
Navegador ──► start.ps1 ──► SEC          Proceso automático (cada 5-15 min)
 (lee 600 PDF,             Cámara           ├─ lee Cámara, Senado, SEC, precios
  950 precios,             Senado           └─ guarda data/*.json
  4 min la 1.ª vez)        Yahoo                          │
                                         Navegador ──► data/*.json  (1-2 s)
```

Ventajas:
- Carga en 1-2 segundos en vez de 4 minutos.
- La SEC, la Cámara y el Senado ven un solo cliente, no uno por visitante. Así no hay riesgo de bloqueo por el límite de la SEC (10 peticiones por segundo).
- Ya no hace falta exponer un proxy de datos en internet.
- La interfaz actual se reutiliza casi entera. El código ya está separado en funciones `load…` (datos) y `render…` (pantalla).

## Fases

### Fase 0: decisiones y trámites (tú, en paralelo con lo demás)

| Tarea | Detalle |
|---|---|
| Condiciones del Senado | efdsearch.senate.gov prohíbe el uso comercial, la calificación crediticia y la recaudación de fondos. Si el sitio va a tener anuncios o suscripciones, consúltalo con un abogado. Alternativa: lanzar sin el Senado y añadirlo después. |
| Proveedor de precios | Yahoo no permite redistribuir sus datos. Hay que elegir un proveedor con licencia para mostrar precios en público. Compara precios y licencia de uso público en el momento de elegir: cambian a menudo. |
| Dominio | Confirmar que govstocks.com está libre y comprarlo (Cloudflare, Namecheap o Porkbun). |
| Marca | Buscar "GovStocks" en la USPTO. Hay un producto parecido en Product Hunt. |
| Correo de contacto | Un correo real para el `userAgent` de la SEC y para el pie de la web. Puede ser uno nuevo del dominio. |
| Hosting | Ver la sección "Dónde alojarla". |

### Fase 1: el proceso que prepara los datos

Mover al servidor la parte de "datos" de `app/index.html`:

| Hoy (en el navegador) | Pasa a… |
|---|---|
| `loadHouse`, `parsePTR` (PDF con pdf.js) | Proceso automático. pdf.js también funciona en servidor (`pdfjs-dist`). |
| `loadSenate`, `parseSenatePtr` + la sesión del Senado en `start.ps1` | Proceso automático. |
| `loadInvestors`, `load13FTable` (13F, incluido el arreglo del 13F-NT) | Proceso automático, una vez al día basta. |
| `loadInsiders` (Formulario 4) | Proceso automático, cada 5-15 min. |
| `loadPrices` (incluidas las equivalencias `TICKER_ALIAS`) | Proceso automático, con el proveedor nuevo. |
| `loadInsiderProfile` (perfil de un directivo, bajo demanda) | Pequeña función en el servidor con caché, o precalcular los directivos que aparecen en la web. |

Resultado: unos pocos archivos, por ejemplo `data/congress.json`, `data/investors.json`, `data/insiders.json`, `data/prices.json` y `data/meta.json` (hora de la última actualización y estado de cada fuente).

Lenguaje recomendado: **JavaScript (Node.js)**, porque el código actual ya está en JavaScript y se puede copiar casi tal cual. Tu PC no tiene Node, pero no hace falta: se ejecuta en el servidor.

Cuidados:
- Guardar lo ya leído (cada PDF y cada informe se lee una sola vez) para no repetir trabajo.
- Respetar el límite de la SEC: máximo 10 peticiones por segundo y un `userAgent` con el correo real.
- Si una fuente falla, conservar los datos anteriores y marcarla en `meta.json`, en vez de dejar la web vacía.

### Fase 2: la página pública

- Cambiar `app/index.html` para que lea `data/*.json` en vez de llamar a `/api/fetch`.
- La pestaña **Live** pasa a "actualizado hace X minutos" y consulta `meta.json` cada minuto.
- Quitar `/api/fetch`, `/api/senate/*` y `/api/config` de la versión pública.
- Revisar el diseño en el móvil.
- Añadir páginas legales:
  - "Esto no es asesoramiento de inversión";
  - privacidad;
  - condiciones de uso;
  - aviso de que las cifras del Congreso son estimaciones (rangos y hasta 45 días de retraso).
- Indicar las fuentes y la hora de cada dato. Ya está en la pestaña About; solo hay que ampliarla.

### Fase 3: lanzamiento

- Publicar en el dominio con HTTPS.
- Avisos si una fuente deja de actualizarse más de X horas. Puede ser un correo o un servicio gratuito de monitorización.
- Probar con unos pocos usuarios antes de anunciarla.
- Mantener `start.ps1` para tu uso personal en local.

## Dónde alojarla

| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **A. Recomendada para empezar:** GitHub Actions + hosting estático (Cloudflare Pages o GitHub Pages) | Una tarea programada ejecuta el proceso cada 15 min, guarda los JSON y publica la web. | Gratis o casi. Sin servidor que mantener. | Retraso de 5-15 min (no "cada 10 s"). Los horarios de GitHub Actions no son exactos. El Senado o la SEC podrían bloquear sus IP: hay que probarlo. |
| **B.** Servidor pequeño (VPS) | El proceso corre continuamente; la web se sirve desde el mismo servidor. | Puede actualizar cada minuto. IP fija. | Coste mensual bajo pero fijo. Hay que mantenerlo (actualizaciones y seguridad). |
| **C.** Cloudflare Workers + almacenamiento | Funciones programadas y archivos en Cloudflare. | Barato y rápido en todo el mundo. | Límites de tiempo por ejecución, poco cómodos para leer cientos de PDF la primera vez. |

Recomendación: empezar con **A**. Si hace falta más rapidez o hay bloqueos, pasar a **B**. El código del proceso sirve igual para las dos.

## Orden de trabajo propuesto

1. Fase 0: decisiones (Senado, proveedor de precios, hosting). Algunas pueden ir en paralelo con el paso 2.
2. Crear el repositorio (git) del proyecto. Hoy no hay control de versiones, y antes de cambios grandes hace falta.
3. Fase 1, empezando por la Cámara y los insiders (sin restricciones de uso), luego 13F, precios y, si se decide, el Senado.
4. Fase 2: adaptar la página a los JSON.
5. Fase 3: dominio, legal, avisos y lanzamiento.

## Decisiones (27-11-2026)

| # | Pregunta | Decisión |
|---|---|---|
| 1 | ¿Gratis o con ingresos? | **Con anuncios o suscripción.** |
| 2 | ¿Senado desde el principio? | **Después**, cuando estén revisadas sus condiciones (prohíben el uso comercial). |
| 3 | ¿Retraso aceptable y hosting? | **~15 minutos: opción A** (GitHub Actions + hosting estático). |
| 4 | ¿Proveedor de precios? | **Gratuito con límites**, pero ver el conflicto de abajo. |
| 5 | ¿Cuenta de GitHub? | **Crearás una nueva** en github.com. Este PC todavía no tiene git ni Node instalados. |

### Estado (27-11-2026)

- Instalados con winget: Git 2.56.1, Node.js 26.13.1 y GitHub CLI (`gh`) 2.106.0.
- Repositorio git local creado en la rama `main`. Primer commit `98d3db2`, firmado como `ameto25` con la dirección privada de GitHub.
- Cuenta de GitHub creada: `ameto25`.
- **Siguiente paso:** terminar el inicio de sesión de `gh`. En la terminal, ejecuta `gh auth login --hostname github.com --git-protocol https --web`, responde **Y**, copia el código y autorízalo en el navegador. Después se crea el repositorio privado `govstocks`, se sube el commit y empieza la Fase 1.

### Estado (02-12-2026): Fase 1 empezada

- Repositorio privado `ameto25/govstocks` en GitHub. Invitado `niconv10` (Nicolás) con permiso de escritura.
- Nuevo proceso de datos en `job/` (ver `job/README.md`): `node run.js` escribe `data/congress.json` (Cámara), `data/insiders.json` (Form 4, 30 días acumulados), `data/investors.json` (13F) y `data/meta.json`.
- Comprobado: las operaciones de la Cámara salen idénticas a las de la app en el navegador (425 de 425 informes comparados con la foto del 28-11). Primera ejecución completa: ~1 min. Las siguientes: unos segundos, porque solo leen lo nuevo.
- Si una fuente falla, se conserva su archivo anterior y `meta.json` lo indica (probado cortando la red).
- **Falta en la Fase 1:** precios (pendiente de proveedor), perfiles de directivos bajo demanda y, más adelante, el Senado.
- **Siguiente:** Fase 2 (que `app/index.html` lea `data/*.json`) y la tarea programada de GitHub Actions.

### Estado (02-12-2026): Fase 2 empezada

- `app/index.html` tiene ahora dos modos. Con `start.ps1` funciona igual que antes. Publicada junto a `data/`, lee los archivos preparados, consulta `meta.json` cada minuto y muestra "Updated X min ago" y las filas nuevas.
- Sin Senado ni precios en la versión publicada. Las clasificaciones por rentabilidad quedan vacías hasta tener un proveedor de precios.
- Añadidos en About: aviso de que no es asesoramiento, condiciones de uso, privacidad y retraso de las declaraciones. Pie de página con el aviso. **Conviene que un abogado revise estos textos antes de lanzar.**
- Revisado en móvil (375 px).
- `job/build-site.js` arma `site/`. Borrador de GitHub Actions en `.github/workflows/update-data.yml` (solo manual por ahora).
- **Decidido (02-12-2026):** repositorio público, GitHub Pages, actualización cada 15 minutos. Correo de la SEC en el secret `GOVSTOCKS_UA`.
- **En línea desde el 03-12-2026 (UTC):** https://ameto25.github.io/govstocks/ — primera ejecución correcta en 1 min 22 s; ni la Cámara ni la SEC bloquean a GitHub.
- Ojo: GitHub desactiva las tareas programadas de un repositorio público tras 60 días sin commits. Si pasa, se reactivan desde la pestaña Actions.
- 03-12-2026: acciones del workflow actualizadas (ya no usan Node 20). La web oculta YTD Leaders hasta que haya precios y lleva `noindex` mientras sea beta (`build-site.js --index` lo quita).
- **Importante antes de cobrar:** la ley de ética (Ethics in Government Act, 5 U.S.C. § 13107(c)) prohíbe el uso comercial de las declaraciones financieras de **todo** el Congreso, también de la Cámara, salvo a los medios de comunicación. Hay que consultarlo con un abogado antes de poner anuncios o suscripción. GitHub Pages tampoco admite webs comerciales: habrá que cambiar de hosting.
- **Pendiente:** proveedor de precios, revisión legal de los textos, buscar la marca en la USPTO, decidir el dominio y activar el aviso por correo si falla una ejecución (github.com/settings/notifications → Actions → "Only notify for failed workflows").

### Conflicto entre las decisiones 1 y 4

Según una búsqueda del 27-11-2026, ningún proveedor conocido permite mostrar precios en una web comercial con su plan gratuito. Los planes gratis de Alpha Vantage, Twelve Data, Tiingo, Marketstack, EODHD, Finnhub y Massive (antes Polygon.io) son para uso personal, interno o no comercial. Algunos planes baratos sí incluyen uso comercial (por ejemplo, el plan de 9,99 $/mes de Marketstack, según una comparativa), pero los planes con derechos de "display & redistribution" pueden ser mucho más caros. Las fuentes son blogs de comparativas y no coinciden en todo: hay que leer las condiciones actuales de cada proveedor antes de elegir.

**Camino propuesto:**
1. **Beta sin anuncios ni suscripción**, con un proveedor gratuito cuya licencia lo permita. Sirve para probar la web con usuarios reales.
2. **Antes de activar anuncios o suscripción**, pasar a un plan de pago con uso comercial y mostrar precios en público ("display"). Basta con cierres diarios, que es lo más barato.
3. El Senado se añade cuando un abogado haya revisado sus condiciones para un sitio con ingresos.

Fuentes consultadas:
- https://www.moneyflock.com/contents/articles/free-stock-api-commercial-use-licensing
- https://qveris.ai/guides/free-financial-api-comparison
- https://bestmarketdataapi.com/free-market-data-api/
- https://massive.com/stocks
