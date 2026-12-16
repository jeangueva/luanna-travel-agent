# Calendario de competencias

La portada y `/eventos` muestran lo que hay en `web/data/eventos.json`.

## Se actualiza solo

1. Cada día a las 3:00 de Lima, la tarea `.github/workflows/calendario.yml` consulta las fuentes, corre las pruebas y guarda los cambios en `main`. Solo toca los datos del calendario.
2. El sitio lee ese archivo desde GitHub y refresca sus páginas cada hora. No hace falta desplegar.

Si la tarea falla, GitHub avisa por correo y el sitio sigue con el calendario anterior. Si desaparece de golpe un tercio de los eventos, no se guarda nada.

Para correrla en el momento: pestaña *Actions → Calendario → Run workflow*, o `cd web && npm run eventos` en local.

Si una fuente falla se conservan sus eventos anteriores. Los avisos "sin ciudad conocida" señalan eventos nuevos que hay que agregar a la tabla de ciudades de `web/scripts/importar-eventos.ts`.

## Fuentes

| Fuente | Deporte | Cómo |
|---|---|---|
| Finisher Data | Varios, sobre todo Perú y Ecuador | automática |
| HYROX | HYROX | automática |
| UTMB World Series | Trail | automática |
| GFNY | Ciclismo | automática |
| Worlds Marathons | Running | automática, solo las de `data/worlds-marathons.json` |
| Oceanman, World Triathlon, IRONMAN y sueltos | Natación, triatlón | a mano, en `data/manual.json` |

Solo se toman datos de hecho (nombre, fecha, lugar, enlace) y siempre se enlaza a la fuente; nunca textos ni imágenes. No se usan Finishers (sus términos prohíben extraer el calendario), Ahotu (bloquea el acceso) ni la web de IRONMAN (bloquea consultas automáticas).

Ubicación: OpenStreetMap (Nominatim), con caché en `data/geocache.json`. Aeropuertos: OurAirports.
`precision: "ciudad"` significa que la fuente no da la sede exacta; la página lo avisa.

## Ingresos

Hoteles por Stay22 (`NEXT_PUBLIC_STAY22_AID`) y vuelos por Travelpayouts/Aviasales (`NEXT_PUBLIC_TP_MARKER`). Hotellook cerró en octubre de 2025 y ya no se usa.

La ingesta semanal de `ingest/` (Brave + LLM) es de la versión anterior y no alimenta este calendario.
