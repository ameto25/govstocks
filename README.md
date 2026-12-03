# GovStocks

> **Versión 2 (rama `redesign/v2`)**: la web publicada pasa a ser `web/` (Next.js, widgets, modo claro/oscuro, una página por congresista, fondo y ticker). Lo de abajo describe el **modo local antiguo** para Windows, que se mantiene como herramienta interna. Ver `web/README.md`, `CLAUDE.md` (reglas y agentes) y `docs/` (monetización y preguntas legales).

Una app que sigue todas las operaciones con acciones de:

- **El Congreso de EE. UU.**: Cámara de Representantes y Senado (informes de la ley STOCK Act)
- **Inversores famosos**: Buffett, Ackman, Druckenmiller, Tepper, Cathie Wood, Dalio y más (formularios 13F de la SEC)
- **Directivos de empresas** ("insiders"): consejeros, directivos y accionistas con más del 10 % (Formulario 4 de la SEC)

No hace falta instalar nada. Funciona en Windows con PowerShell, que ya viene incluido.

## Cómo abrirla

1. Haz doble clic en **`Start GovStocks.bat`**.
2. Se abre una ventana negra (el servidor local) y el navegador en http://localhost:8787.
   Deja la ventana negra abierta mientras usas la app.
3. La primera vez tarda unos 3 o 4 minutos porque descarga todos los informes. Después tarda unos 10 segundos.

Para cerrarla, cierra la ventana negra o pulsa Ctrl+C dentro de ella.

## Qué hace

| Pestaña | Qué muestra |
|---|---|
| **Live** | Cada movimiento de todas las fuentes, el más reciente primero. Comprueba cada 10 s si hay nuevos informes de directivos y cada 2 min si hay nuevos de la Cámara o del Senado. Las novedades salen arriba marcadas como **NEW**. |
| **YTD Leaders** | Los mejores operadores del Congreso del año comparados con el S&P 500, la rentabilidad en lo que va de año de cada inversor famoso, las mejores operaciones, las acciones más compradas, las nuevas posiciones de los fondos y las mayores compras de directivos. |
| **Congress** | Todas las operaciones de la Cámara y del Senado del año, con búsqueda, filtros y orden. |
| **Investors** | Las participaciones 13F de cada inversor, con lo que es nuevo, lo que aumentó, lo que redujo y lo que vendió del todo. |
| **Insiders** | Todos los movimientos recientes de directivos: compras, ventas, premios en acciones, ejercicio de opciones, regalos y más. |
| **Clic en un nombre** | Abre el perfil de esa persona con su cartera y todas sus operaciones. Para un congresista, la cartera se estima a partir de sus operaciones e incluye un enlace a su informe anual. Para un directivo, la cartera es real: las acciones que declara en sus informes a la SEC. |

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `Start GovStocks.bat` | Abre la app (doble clic). |
| `start.ps1` | Servidor local en PowerShell. Descarga los datos públicos para el navegador, los guarda en `cache/` y gestiona la sesión del sitio del Senado. |
| `app/index.html` | La app completa: interfaz, lectura de los informes y cálculos. |
| `config.json` | La lista de inversores famosos y el `userAgent` que se envía a la SEC. La SEC pide un correo de contacto real, así que cambia `admin@example.com` por el tuyo. |
| `cache/` | Copia local de los datos descargados. Se puede borrar sin problema: se vuelve a descargar sola. |

Para **añadir un inversor**, busca su CIK en https://www.sec.gov/edgar/search y añade una línea en `config.json`.

## Fuentes de datos (gratuitas y públicas)

- **Cámara**: https://disclosures-clerk.house.gov. Índice anual en ZIP e informes en PDF. La app lee los PDF con pdf.js.
- **Senado**: https://efdsearch.senate.gov. Hay que aceptar sus condiciones de uso: nada de uso comercial, calificación crediticia ni recaudación de fondos. El servidor local las acepta automáticamente, así que **esta app es solo para investigación personal**.
- **SEC EDGAR**: formularios 13F y Formulario 4 (data.sec.gov y www.sec.gov). Límite de la SEC: 10 peticiones por segundo.
- **Precios**: los gráficos públicos de Yahoo Finance.

## Limitaciones

- Los congresistas declaran un **rango** de importe (por ejemplo, de $1,001 a $15,000) y tienen hasta 45 días para hacerlo. Las rentabilidades y las carteras de los congresistas son **estimaciones**.
- Los formularios 13F son trimestrales y se presentan hasta 45 días después del cierre del trimestre.
- Los informes del Congreso presentados en papel y escaneados no se pueden leer: solo aparecen como enlace.
- Esto no es asesoramiento de inversión.

## Notas sobre el nombre

- govtracker.com y govtracker.org ya estaban registrados. Además, GovTrack.us es un sitio conocido con un nombre muy parecido.
- **govstocks.com** y govstocktracker.com parecían libres el 21-11-2026, pero aún no estaban comprados. Confírmalo en un registrador (Namecheap, Cloudflare o Porkbun) antes de comprar.
- Existe un producto llamado "Government Stock Tracker" en Product Hunt. Antes de lanzar la app al público, busca la marca en la oficina de marcas de EE. UU. (USPTO).
- Ya existen muchas apps parecidas: Quiver Quantitative, Capitol Trades, Unusual Whales, HedgeFollow, Whalex y otras.

## Ideas para seguir

- Alertas por correo o en el móvil cuando un congresista o un directivo concreto opere.
- Publicar la app en internet con un servidor real, en lugar del servidor local de PowerShell.
- Leer los informes anuales de los congresistas para mostrar su patrimonio completo.
- Añadir los formularios 13D/G (inversores que superan el 5 % de una empresa).

## Historial de cambios

- **21-11-2026**: primera versión (Cámara, Senado, 13F, Formulario 4 y precios).
- **27-11-2026**: revisión completa; las cinco fuentes cargan bien. Cambios en `app/index.html`:
  - Si un inversor presenta un **13F-NT** (sus posiciones las declara otra entidad), la app sigue a esa entidad. Así Bill Ackman muestra el 13F de Pershing Square Inc. en lugar del de marzo. Ese informe incluye unos $10B de acciones propias de Pershing Square Inc. (PS), un 33 % del total.
  - Precios: equivalencias para símbolos que cambiaron (SQ → XYZ, BK → BNY, UHALB → UHAL-B, BRKB, BFB), los símbolos provisionales terminados en V se buscan sin la V (HONAV → HONA) y se reintenta una vez si Yahoo tarda demasiado. Unos 16 tickers siguen sin precio porque ya no cotizan.
  - Las ~300 operaciones del Congreso que salen repetidas vienen así en los propios informes; no es un fallo.

**Pendiente**: cambiar `admin@example.com` en `config.json` por un correo real; decidir si se excluyen las acciones PS de la cartera de Ackman.

Creada el 21-11-2026.
