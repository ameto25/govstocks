# Proceso de datos de GovStocks (Fase 1 de PLAN-LIVE.md)

Descarga los informes públicos y guarda los resultados ya preparados en `data/`. La futura página pública solo tendrá que leer esos archivos (Fase 2).

| Archivo | Contenido | Fuente |
|---|---|---|
| `data/congress.json` | Operaciones de la Cámara de este año (`trades`) y enlaces a los informes anuales (`houseAnnual`) | PDF de disclosures-clerk.house.gov |
| `data/insiders.json` | Movimientos de directivos (Form 4) de los últimos 30 días | Feed de "últimas presentaciones" de la SEC |
| `data/investors.json` | Cartera 13F de los fondos de `config.json`, con cambios respecto al trimestre anterior | EDGAR (SEC) |
| `data/meta.json` | Hora de la última actualización, número de registros y estado (`ok`/`error`) de cada fuente | — |

Los campos son los mismos que usa hoy `app/index.html` (`S.trades`, `S.insiders`, `S.investors`, `S.houseAnnual`), para que la Fase 2 cambie lo mínimo.

**Aún no incluido:** el Senado (pendiente de revisión legal) y los precios (pendiente de elegir proveedor con licencia).

## Cómo ejecutarlo

Desde la carpeta `job`:

```powershell
npm install
node run.js
```

- `node run.js insiders`: solo una fuente (`house`, `insiders`, `investors`).
- `--force`: actualiza también los 13F aunque se hayan actualizado hace menos de 20 horas.
- `--out <carpeta>` y `--cache <carpeta>`: cambian dónde se guardan los datos (por defecto `data/`) y la caché (por defecto `job/.cache/`).
- El correo de contacto para la SEC sale de la variable `GOVSTOCKS_UA`; si no existe, del `userAgent` de `config.local.json` (archivo privado, fuera de git); y si tampoco, del de `config.json`. Mientras sea `admin@example.com` el proceso avisa.

La primera ejecución de `house` lee todos los PDF del año (unos minutos). Las siguientes solo leen los nuevos: cada PDF, Form 4 y 13F ya leído queda en `job/.cache/` y no se vuelve a descargar. En GitHub Actions habrá que conservar esa carpeta entre ejecuciones (`actions/cache`).

## Qué pasa si algo falla

- Si una fuente falla entera, o de repente devuelve 0 registros, se conserva su archivo anterior y `meta.json` la marca con `"status": "error"` y el motivo. El proceso termina con código 1 para que el programador de tareas lo avise.
- Si fallan solo algunos informes, el resto se guarda y `meta.json` indica cuántos fallaron (`failed`). Se reintentan en la siguiente ejecución.
- Las peticiones a la SEC van a un máximo de ~8 por segundo (su límite es 10). Los errores 429 y 5xx se reintentan dos veces.
- Los archivos se escriben de forma atómica: quien los lea nunca ve uno a medias.

## Estructura

- `run.js`: decide qué fuentes tocan, escribe los JSON y `meta.json`.
- `sources/house.js`, `sources/insiders.js`, `sources/investors.js`: copias de las funciones `load…`/`parse…` de `app/index.html`, adaptadas a Node. Si cambias un analizador en la app, cámbialo también aquí y sube su `PARSER_VERSION` para que se vuelvan a leer los informes guardados en caché.
- `lib/util.js`: descargas con caché y límite de la SEC, y lectura de XML.

## Armar y probar la web

```powershell
node build-site.js
node serve-site.js
```

`build-site.js` crea `site/` con la web v2 ya construida (`web/out`, primero `cd web && npm ci && npm run build`) y una copia fresca de `data/*.json`. Con `--legacy` usa el antiguo `app/index.html` (para volver atrás). El `noindex` de la beta lo pone ahora el build de la web (`SITE_INDEX=1` para quitarlo). `serve-site.js` la sirve solo en este equipo en http://localhost:8792 (en `.claude/launch.json` como `site`; `web-out` sirve `web/out` en el 8793). Tests del job: `npm test`.

La página detecta sola en qué modo está: si encuentra `data/meta.json` junto a ella, lee los archivos preparados y consulta `meta.json` cada minuto (las filas nuevas salen marcadas como NEW). Si no, como con `start.ps1`, descarga y lee los informes ella misma.

## Tarea automática (GitHub Actions)

`.github/workflows/update-data.yml` ejecuta el proceso, arma la web y la publica en GitHub Pages. Se ejecuta cada 15 minutos (y a mano desde la pestaña Actions). Usa el secret `GOVSTOCKS_UA` del repositorio para el correo de la SEC. Los datos y la caché pasan de una ejecución a otra con `actions/cache`.
