# GovStocks web (v2)

Frontend de GovStocks: Next.js (export estático) + React + TypeScript + Tailwind v4 + shadcn/ui.
Lee solo los JSON que escribe el proceso de datos (`../data/*.json`).

```bash
npm ci
npm run dev        # http://localhost:3000 (copia ../data a public/data)
npm test           # Vitest: lib/*.test.ts
npm run lint
npm run build      # genera out/ (HTML estático); BASE_PATH=/govstocks para GitHub Pages
```

- `app/`: rutas (`/`, `/leaders`, `/congress`, `/congress/[slug]`, `/investors`, `/investors/[cik]`, `/insiders`, `/ticker/[symbol]`, `/about`).
- `components/views/`: vistas cliente; `components/ui/`: componentes shadcn (y de 21st.dev, tras revisarlos).
- `lib/metrics.ts` y `lib/format.ts`: cálculos puros con tests.
- `lib/data.tsx`: carga y refresco de datos en el navegador (consulta `meta.json` cada minuto).
- Variables de build: `BASE_PATH`, `SITE_INDEX=1` (permite indexar), `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_URL`, `DATA_DIR`.

Componentes de 21st.dev: `npx shadcn@latest add "<url del componente>"` y revisión según `CLAUDE.md` (licencia, código, dependencias).
