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
| L'Étape by Tour de France | Ciclismo | automática, solo las que ya tienen fecha |
| Worlds Marathons | Running | automática, solo las de `data/worlds-marathons.json` |
| Oceanman, World Triathlon, IRONMAN, XTERRA y sueltos | Varios | a mano, en `data/manual.json` |

Solo se toman datos de hecho (nombre, fecha, lugar, enlace) y siempre se enlaza a la fuente; nunca textos ni imágenes. No se usan Finishers (sus términos prohíben extraer el calendario), Ahotu (bloquea el acceso), Asdeporte y RunChile (sus términos no permiten copiar el contenido) ni la web de IRONMAN (bloquea consultas automáticas).

Ubicación: OpenStreetMap (Nominatim), con caché en `data/geocache.json`. Aeropuertos: OurAirports.
`precision: "ciudad"` significa que la fuente no da la sede exacta; la página lo avisa. En HYROX se lee la dirección que publica cada evento y se guarda en `data/sedes.json`.

## Avisos por correo

`/api/avisos` guarda correo y competencia (migración `007_calendario_avisos.sql`) y los avisos quedan activos al momento; manda un correo de bienvenida con el enlace de baja. La tarea que cada 6 horas llama a `/api/auditar/cron` envía las novedades, entre las 7:00 y las 19:00 de Lima: abre la inscripción, cambia la fecha, o faltan 60 y 21 días. Al día siguiente de terminar sale el último, «¿Cómo te fue?», y el aviso se borra. Topes: 5 confirmaciones por correo y 80 en total al día. Sin `RESEND_API_KEY` el botón no aparece.

## Precio de referencia del vuelo

`/api/precio` pregunta a Travelpayouts qué vuelos encontraron otros viajeros. Devuelve hasta 5: primero los de las fechas elegidas y luego los del mes que dejan llegar antes de la carrera y volver después. Pide el mercado del país de salida (por defecto Travelpayouts solo mira el ruso) y suma las fechas cercanas y hasta 3 combinaciones de ida y vuelta por separado. Algunas rutas no tienen datos. Los nombres de aerolíneas están en `web/data/aerolineas.json`. Necesita el secreto `TRAVELPAYOUTS_TOKEN`; sin él no se muestra ningún precio. Stay22 no tiene abierto el acceso a su API de precios, así que no se estima el hotel.

## Ingresos

Hoteles por Stay22 (`NEXT_PUBLIC_STAY22_AID`) y vuelos por Travelpayouts/Aviasales (`NEXT_PUBLIC_TP_MARKER`). Hotellook cerró en octubre de 2025 y ya no se usa.

La ingesta semanal de `ingest/` (Brave + LLM) es de la versión anterior y no alimenta este calendario.

## Novedades, vuelos que bajan, temporada y guía

Todo funciona sin cuenta. Cada correo lleva a `/avisos/<id>`, donde se cambia, pausa o borra; el id es secreto y es el permiso.

- **Competencias nuevas:** con un deporte o un país elegido, "Avísame de nuevas así" guarda la búsqueda (`calendario_busquedas`, una fila por correo y hasta 5 búsquedas). `calendario_vistos` anota cuándo apareció cada competencia. Sale un correo solo si hay algo nuevo, con 5 como máximo y 14 días entre uno y otro.
- **Vuelo que baja:** `calendario_vuelos` guarda la ruta y el precio inicial. En cada vuelta se miran las 6 rutas con más tiempo sin revisar; se avisa si baja 10 % o más y no antes de 3 días del aviso anterior.
- Los tres envíos corren en `/api/auditar/cron`, cada uno aparte. El tope de 80 altas al día es entre todos.
- **Mis carreras** (`/mis-carreras`) vive en el navegador. El enlace `?c=slug,slug` la lleva a otro equipo.
- **Antes de viajar:** `scripts/guia.ts` corre después del importador y agrega a cada competencia la altitud (Mapzen, por OpenTopoData) y el clima del mes (CHELSA V2.1, dominio público). Si una fuente falla, el calendario se guarda igual.

Antes de publicar esta parte hay que aplicar `008_calendario_novedades.sql`: sin ella fallan también los avisos de siempre.

## Cuánto cuesta, calendario, cerca de ti, países, organizadores y bici

- **Cuánto cuesta ir** (`src/lib/hotel.ts`, en `PlanViaje`): vuelo más barato de la lista o la referencia, más hotel × noches. Dos personas comparten habitación. El precio del hotel es una estimación propia por país, con ajustes por ciudad: ninguna fuente da precios de hotel. La inscripción no se suma: enlaza a la web oficial.
- **Calendario** (`src/lib/ics.ts`, `/api/calendario?c=slug,slug`): días completos y UID fijo (`slug@luanna.app`), así una fecha que cambia se mueve en vez de duplicarse. Mi temporada se suscribe con `webcal://` y se refresca cada 12 h.
- **Cerca de ti, sin avión** (`CercaDeTi.tsx`): 450 km en línea recta desde el aeropuerto de tu ciudad. Las posiciones salen de OurAirports en `public/aeropuertos-pos.json`, que escribe el importador.
- **Páginas por país**: `/eventos/<deporte>/<país>` (ej. `/eventos/trail/chile`) usa la misma ruta que una competencia; las competencias terminan en año y no chocan. Van en el sitemap.
- **Agrega tu competencia** (`/agregar`): se guarda en `calendario_propuestas` (migraciones 009 y 010) y llega un correo a team@luanna.app con el enlace secreto `/propuestas/<id>` para aprobar o rechazar. El importador lee las aprobadas de `/api/propuestas` como fuente "Organizador"; su web se acepta sin lista de dominios porque la aprobó una persona. Tope: 25 al día y 5 por buzón real (ana+1@gmail.com cuenta como ana@gmail.com).
- **Viajar con la bici** (`/viajar-con-bici`, `src/lib/bici.ts`): cómo cobra cada aerolínea, desde sus páginas oficiales. Revisar cada pocos meses.

Antes de publicar esta parte hay que aplicar `009_calendario_propuestas.sql`.

## Comparar, cuenta regresiva, entrenamiento y servicios

- **Comparar** (`/comparar?c=a,b,c`): hasta tres carreras; sin `c`, usa Mi temporada.
- **Cuenta regresiva** (`/imagen/cuenta/<slug>.png`): 1080×1920 para historias. Cambia cada día, por eso se guarda una hora como máximo.
- **Plan de entrenamiento** (`/entrenar/<slug>`, `src/lib/entrenamiento.ts`): solo running y trail. Son planes generales escritos aquí, no de un entrenador. Con poco tiempo se llega a menos kilómetros, nunca se sube más rápido, y la página avisa si no alcanza.
- **Condiciones** (`src/lib/condiciones.ts`): clima y altura. No incluye el recorrido porque ninguna fuente da el desnivel.
- **Cerca de la sede**: búsquedas de Google Maps, sin comisión.
- **Fechas sugeridas**: una noche antes; dos con bici; tres desde 2.000 m.
- **Aeropuertos**: `SECUNDARIOS` en el importador descarta los que casi no tienen vuelos comerciales (Albrook, Seletar, Truckee…).

## Mi temporada en varios equipos, correo del mes y calificaciones

Tablas en `migrations/011_temporada_mensual_notas.sql`. **La migración va antes de publicar**: los avisos de siempre también dependen de ella. El tope diario (80 en total y 8 por buzón, `src/lib/envios.ts`) cuenta envíos en `calendario_envios` (migración 012), no altas: reenviar o borrar no lo esquiva. La vista `calendario_correos_hoy` ya no se usa.

- **Mis carreras** (antes «Mi temporada»; `/temporada` redirige a `/mis-carreras` por los enlaces ya enviados; `src/lib/temporada.ts`, `/api/temporada`, `/api/temporada/sync`): vive en el navegador. Quien pide verla en otro equipo recibe un enlace `/mis-carreras#k=…`; esa llave es el permiso. Al abrirlo se pregunta antes de unir, porque el enlace podría ser de otra persona. Se mandan sumas y restas, no la lista entera, para que dos equipos no se pisen. Si el correo ya tenía temporada, solo se reenvía su enlace (como mucho uno cada 10 minutos). Sin abrir el enlace en 7 días, se borra.
- **Correo del mes** (`enviarMensual`): se activa desde la página de cada país (`/eventos/trail/peru`). Sale en la primera semana del mes, solo si hay carreras: primero las que abrieron inscripción en los últimos 31 días (`calendario_vistos.abierta`) y luego las de los próximos cuatro meses.
- **Calificaciones** (`src/lib/notas.ts`, `/api/notas`, `/notas/[id]`): tres aspectos de 1 a 5. Cuentan solo si se confirman desde el correo, una por buzón y carrera; la nueva reemplaza a la anterior. Se juntan todas las ediciones (`serieDe`) y el promedio se muestra desde 3. No comprobamos que la persona la haya corrido.

## Dónde va cada cosa

Regla: cada función vive en un solo sitio, en el momento en que sirve, y nunca hay dos cosas comerciales a la vez.

| Sitio | Lleva | No lleva |
|---|---|---|
| Portada y página de deporte | Calendario y, como mucho, una carrera con «Patrocinado» (solo sin filtros) | Tienda, socios, guías en portada |
| Página de carrera | Hoteles, vuelos, clima (pronóstico real en los últimos días), un botón «Prepara tu carrera» y hasta 3 parecidas | Tienda, socios, publicidad |
| `/preparar/<carrera>` · Entreno | Ritmo, nutrición, plan, imagen para historias y hasta 2 carreras de preparación | Nada en venta |
| `/preparar/<carrera>` · Equipaje | Lista para marcar; un botón abre la tienda solo con lo que falta | Precios |
| `/preparar/<carrera>` · Viaje | Tu viaje día a día, eSIM, seguro, traslado, bici, cerca de la sede y paseos | Tienda |
| `/mis-carreras` | Próximas, Corridas, Presupuesto, Comparar y «Más» (imagen para historias, calendario, compartir con tu club). La medalla sale al decir «Sí, la corrí» y queda en Corridas; «Tu año en carreras» sale ahí solo en diciembre y enero | Nada en venta |
| `/club?n=…&c=…` | Las carreras de un club, para guardar las que quieras. Solo se llega con el enlace | Portada, buscadores, socios |
| `/carreras`, por mes y por ciudad | Para quien llega de Google; se entra desde el pie | Portada, tienda, socios |
| `/guias` | Qué llevar por deporte; se llega desde el pie y la página de deporte | Socios |
| `/organizadores` | Agregar, insertar en su web, destacar | |
| Correo del mes | Un patrocinador con «Publicidad» | Enlaces de Amazon |

- **Socios y tienda** (`src/lib/socios.ts`): salen de las variables `NEXT_PUBLIC_ENLACE_*` y `NEXT_PUBLIC_AMAZON_TAG_*`. Sin variable, esa fila no aparece. Se fijan al compilar: hay que publicar de nuevo para que cambien.
- **Destacadas y patrocinadores** (`src/lib/patrocinios.ts`): dos listas a mano, con fechas. Si coinciden varias destacadas, rotan por día.
- **Corridas y equipaje** (`historial.ts`, `equipaje.ts`): solo en el navegador; no pasan a otros equipos.
- **Presupuesto**: usa el precio típico de hotel y `/api/precio`. Dice qué vuelos faltan en vez de inventarlos.
- **Tarjeta para otras webs** (`/insertar/<carrera>`): sin datos ni formularios, solo enlaces a Luanna.

## Portada

El menú, el título y el calendario van sobre un mismo paisaje (`.care-hero`, en la portada y en cada deporte). `src/components/care/Paisajes.tsx` tiene las seis paletas: Perú, México, Japón, Chile, Brasil e Italia. Cada una dura 16 s y se funde en 6 s, solo con opacidad en CSS. Para añadir una paleta hay que ajustar también los tiempos de `care-paisaje` en `care.css`. Con «reducir movimiento» se queda la de Perú. El detalle de cada competencia y las páginas por país usan el mismo fondo, fijo y con el color de su deporte (`<Paisajes deporte>`), el mismo de las tarjetas `.care-mini-cover`: si cambia uno, cambia el otro. Las demás páginas siguen usando `Escena`.

## Imágenes, medalla, páginas por lugar y pronóstico

- **Imagen para historias:** `/imagen/cuenta/<carrera>.png` (1080×1920). «Voy a correr en Panamá. Faltan 61 días», con el verbo y el color del deporte. Cambia cada día, así que dura una hora en caché.
- **Medalla:** `/imagen/medalla/<carrera>.png`. Cinta con los colores del país (`src/lib/medalla.ts`; un país nuevo sin colores usa los de Luanna y una prueba avisa). No existe antes de la carrera, ni cuando el calendario la olvida a los 90 días; el dibujo en Corridas sí se queda.
- **Por lugar y mes:** `/carreras/<ciudad>-<país>`, `/carreras/<mes>-<año>` y `/eventos/<deporte>/<mes>-<año>`. Van al sitemap solo con 2 carreras por ciudad o 3 por mes; con menos existen, pero sin indexar. Un mes pasado redirige.
- **Pronóstico:** MET Norway (CC BY 4.0, uso comercial permitido con atribución), desde 8 días antes. Reemplaza el clima habitual, las condiciones y lo que toca llevar. Lo pide el servidor con el lugar de la carrera y dos decimales. Si falla o no cubre el día, queda el clima habitual. MET pide identificarse: `METEO_AGENTE` puede llevar el dominio (`luanna.app`); sin él se usa un nombre genérico, que podrían bloquear.

## Día a día, fechas libres y tu año

- **Tu viaje, día a día** (`src/lib/viaje.ts`): en `/preparar/<carrera>` · Viaje. Usa las fechas elegidas al buscar hotel o vuelo, que se guardan en el navegador; si no hay, las sugeridas.
- **Fechas libres** (`src/lib/libre.ts`): al final del panel «Fecha» de la portada. Queda en la dirección como `?desde=…&hasta=…`. La carrera entera debe caber; en las de más de tres días basta con uno, y la lista avisa «revisa qué día te toca».
- **Tu año en carreras** (`src/lib/anio.ts`): la imagen se dibuja en el navegador, así que las carreras corridas no salen de ahí. Muestra hasta 6 medallas.

## Correo del final, clubes y carrera de preparación

- **«¿Cómo te fue?»** (`toca` y `correoFinal`): un solo correo, entre el día siguiente y una semana después de `fin`. No da por hecho que la persona corrió. Lleva a `/mis-carreras?corri=<carrera>`, que pregunta y entrega la medalla aunque la carrera no esté guardada en ese equipo. Solo lo recibe quien se apuntó después de `DESDE_FINAL`: a los anteriores se les prometió escribirles por otros motivos. Esa fecha debe ser igual o posterior a la publicación.
- **Club** (`src/lib/club.ts`): nombre y carreras viajan en el enlace; no se guarda nada en el servidor. Como el nombre lo escribe cualquiera, no admite direcciones web ni sale en la vista previa o en buscadores. Si el club cambia su lista, comparte otro enlace. Los enlaces antiguos `/mis-carreras?c=…` siguen sirviendo.
- **Carrera de preparación** (`src/lib/preparacion.ts`): de 3 a 8 semanas antes, a 1.500 km como mucho de tu ciudad (o de la sede si no la sabemos) y con una distancia al menos 25 % más corta. La distancia sale de la fuente o del nombre. Sin ninguna, el bloque no aparece.
