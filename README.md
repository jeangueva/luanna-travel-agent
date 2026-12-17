# Luanna

Encuentra tu próxima competencia y organiza el viaje: hoteles cerca del evento y vuelos a esa ciudad. En línea en [luanna.app](https://luanna.app).

Running, trail, natación, ciclismo, triatlón, duatlón, acuatlón, acuabike y HYROX. Un deporte solo aparece si tiene fechas próximas.

## Cómo está armado

| Parte | Dónde |
|---|---|
| Sitio (vinext + React, en Cloudflare Workers) | `web/` |
| Calendario y su importador | `web/data/`, `web/scripts/importar-eventos.ts` — ver [EVENTOS.md](EVENTOS.md) |
| Actualización diaria | `.github/workflows/calendario.yml` |
| Sistema de diseño | `design-system/luanna-care/MASTER.md`, `web/src/care.css` |
| Ayuda con reservas (`/plataforma`) | `web/src/components/plataforma/`, `web/app/api/auditar/` |
| Tareas programadas de esa ayuda | `ingest/` |

Las demás carpetas (`agent/`, `services/`, `workers/`, etc.) son de versiones anteriores y el sitio no las usa.

## Trabajar en local

```bash
cd web
npm install
cp .env.example .env   # IDs de afiliado y, si hace falta, la base de datos
npm run dev
npm test
npm run eventos        # actualiza el calendario
```

## Publicar

Las fechas se publican solas. Los cambios de código, así:

```bash
cd web && npm run build && npx wrangler deploy
```

## Ingresos

Comisiones de afiliado: alojamiento por Stay22 y vuelos por Travelpayouts (Aviasales). Para quien visita el sitio es gratis.
