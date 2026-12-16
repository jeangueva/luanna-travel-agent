# Calendario de competencias

La portada y `/eventos` muestran lo que hay en `web/data/eventos.json`. No hay base de datos: el archivo se genera, se revisa y se publica con el despliegue.

## Actualizarlo

```bash
cd web && npm run eventos   # unos 4 minutos
git diff data/eventos.json  # revisar altas, bajas y cambios de fecha
```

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
