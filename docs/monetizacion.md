# Monetización de GovStocks: plan (sin activar)

> Estado: **propuesta**. No se activa ningún cobro, anuncio ni cuenta de pago hasta que un abogado revise `docs/legal-preguntas-abogado.md`.
> Este documento no es asesoría legal ni financiera. Lo mantiene el agente `product-strategist`.

## 1. Qué se puede y qué no (resumen de la investigación del 03-12-2026)

| Se puede (con revisión de abogado) | No se puede o es de alto riesgo |
|---|---|
| Mostrar las operaciones **gratis** y cobrar por **valor añadido**: alertas, watchlists, análisis, filtros avanzados, exportaciones, API | Cobrar por los **datos crudos** del Congreso: 5 U.S.C. § 13107(c) prohíbe el uso comercial salvo a medios de comunicación |
| Datos de la SEC (13F y Form 4): públicos y sin esa restricción | Datos del Senado (efdsearch.senate.gov) sin revisión legal: su aviso prohíbe el uso comercial |
| Precios con un plan que incluya **derechos de display** para usuarios (bastan cierres diarios) | Yahoo Finance / yfinance en un producto de pago (sus términos lo prohíben) |
| Contenido impersonal y periódico (exclusión de editores de la SEC, *Lowe v. SEC*, 1985) | Recomendaciones personalizadas, copy-trading o ejecución de órdenes (requiere registrarse como RIA, como Autopilot) |
| Hosting comercial (Cloudflare Pages, Vercel Pro, Netlify Pro) | Cobrar mientras la web siga en GitHub Pages (sus términos no permiten sitios comerciales) |

## 2. Cómo lo hace la competencia

| Producto | Modelo |
|---|---|
| Capitol Trades (2iQ) | Web gratuita; 2iQ vende datos institucionales aparte |
| Quiver Quantitative | Freemium (Premium ~$25/mes); su API personal no incluye derechos comerciales |
| Unusual Whales | Herramientas gratis + suscripción con alertas del Congreso, flujo de opciones, etc. |
| Autopilot | Copy-trading de carteras; **registrado como RIA** ante la SEC |

Patrón común: la información básica es gratis y se cobra por herramientas.

## 3. Planes propuestos

| Plan | Precio orientativo | Para quién | Incluye |
|---|---|---|---|
| **Free** | $0 | Todos | Feed en vivo, perfiles, leaders, páginas de ticker (lo de hoy) |
| **Pro** | $9–15/mes o $90–120/año | Inversores particulares | Alertas por email cuando un congresista, fondo o insider seguido opere; watchlists; rendimiento desde la operación (con precios con licencia); exportar CSV |
| **API / Pro+** | $49–199/mes | Profesionales y desarrolladores | API de datos **SEC** y métricas derivadas; datos del Congreso solo si el abogado lo aprueba |

Métricas a seguir: visitas → registro (Free con email) → conversión a Pro, retención a 30 y 90 días y costes por usuario (datos y envío de emails).

## 4. Costes dentro de ~$100/mes

| Concepto | Opción | Coste estimado |
|---|---|---|
| Hosting comercial | Cloudflare Pages (plan gratuito permite uso comercial) | $0 |
| Precios con derechos de display (cierres diarios) | Pedir presupuesto por escrito a varios proveedores (Massive/Polygon, Tiingo, Finnhub, EODHD, Marketstack); **confirmar los derechos de display en una web de pago** | $10–80/mes según proveedor (sin verificar) |
| Dominio | .com | ~$12/año |
| Pagos | Stripe (comisión por transacción, sin cuota fija) | % por venta |
| Emails de alertas | Resend / Postmark (plan inicial) | $0–20/mes |

## 5. Pasos, en orden

1. **Abogado** (EE. UU., *securities* y *media law*): revisar `docs/legal-preguntas-abogado.md`.
2. **Marca**: buscar "GovStocks" en USPTO (TESS) y decidir el dominio.
3. **Proveedor de precios** con licencia de display por escrito. Después, activar rendimientos, la pestaña Leaders con retornos y los gráficos de precio (Lightweight Charts, con atribución a TradingView en /about).
4. **Mudanza de hosting** a Cloudflare Pages: el sitio es estático (`web/out` + `data/`). Cambiar `BASE_PATH` a vacío con dominio propio y `SITE_INDEX=1` para indexar.
5. **Cuentas y pagos** (Pro): requiere un backend mínimo (autenticación, Stripe Checkout, envío de alertas). Es la primera parte que no es estática: diseñarla en una rama aparte.
6. Lanzar Pro con precio de lanzamiento y medir.
