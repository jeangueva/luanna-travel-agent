# Luanna — sistema de diseño "Care"

**Para quién:** alguien que va a competir en otra ciudad y quiere resolver el viaje rápido.
**Promesa:** encontrar su competencia, dónde dormir cerca y cómo llegar. Nada más.
**Secundario:** la ayuda con reservas (`/plataforma`), enlazada desde el pie, para quien tuvo un problema con un vuelo o un hotel.
**Tono:** de tú, frases cortas, palabras de todos los días. Sin urgencia, sin cifras de ahorro, sin jerga ("proveedor", "auditoría", "agente").

Los tokens viven en `web/src/care.css` (`--care-*`). Los componentes no escriben colores, tamaños ni espacios sueltos.

## Tipografía
Una familia, **Inter Tight**: 400 en titulares y texto, 500 en botones y nombres, 600 en etiquetas. Nada por debajo de 14px.

| Token | Tamaño | Uso |
|---|---|---|
| `--care-text-sm` | 14px | notas, pie |
| `--care-text-md` | 16px | botones, campos, tarjetas |
| `--care-text-lg` | 18px (17px en móvil) | cuerpo, nombre de la competencia |
| `--care-text-xl` | 22px | pestañas, títulos de panel |
| `--care-text-2xl` | 26–34px | títulos de páginas de lectura |
| `--care-text-hero` | 44–100px | titular de portada; los nombres largos usan 34–64px |

Titulares grandes, ligeros y apretados (-0.05em), centrados, con degradado marrón en cada palabra. Sin mayúsculas sostenidas.

## Espaciado
Escala de 4: `4 8 12 16 24 32 48 64 96` (`--care-1` … `--care-24`).
- Dentro de un control: 12–16. Entre controles: 12–16. Entre grupos de un formulario: 32.
- Dentro de una tarjeta: 24–32. Entre secciones: 64 (48 en móvil).
- Anchos: página 1080px, lectura y formularios 680px.

## Color
Crema `--care-bg`, tinta marrón `--care-ink`, una sola acción marrón oscuro `--care-primary`. El naranja `--care-accent` solo para detalles. Rojo solo para errores. Contraste de texto ≥ 4.5:1 y bordes de campos ≥ 3:1.

## La escena
Portada y competencia comparten `Escena`: una tarjeta grande (radio 34px) con un amanecer entre cerros dibujado en SVG, y encima un panel de vidrio con el contenido. No se usan fotos ni videos: no pesan, no tienen derechos de terceros y no compiten con la lista.

## Forma e iconos
- Radio 14px en campos, 22px en tarjetas, 34px en la escena; botones, chips y pestañas en píldora.
- Alto mínimo: 48px (44px en navegación y chips); pestañas 72px.
- Iconos Lucide de línea, trazo 1.75, junto a un texto. Los decorativos llevan `aria-hidden`.

## Movimiento
- El titular entra palabra por palabra y las tarjetas en cascada, una sola vez, en menos de 1,6 s. Al filtrar no hay animación: la lista responde al instante.
- Hover: sube 2–3px. Curva `--care-ease`.
- Todo es CSS y se apaga con `prefers-reduced-motion`. Sin scroll suavizado por JavaScript ni videos de fondo.

## Navegación
- **Sitio:** solo Ayuda. La marca lleva a la portada. Legales y reservas, en el pie.
- **Calendario:** buscador, chips por deporte y debajo, los países con el mismo botón simple, en una sola fila que se desliza (varios a la vez, Latinoamérica primero). Sin paneles ni casillas. Un deporte sin fechas no se muestra. Los filtros van en la URL.
- **Ayuda con reservas** (`/plataforma`, `/demo`): Nueva · Mis consultas · Ayuda.
- La vista y el caso van en la URL (`?vista=`, `?caso=`, `?tipo=`): atrás y adelante funcionan.

## Contenido de cada pantalla
- **Portada:** título, una línea que dice qué hace Luanna, filtros y las competencias. Nada más.
- **Competencia:** nombre y fecha, fechas de viaje y dos pestañas grandes: Hoteles (abierta, con el mapa) y Vuelos.
- **Regla:** todo a un clic. Solo se explica lo que no es obvio o es un término técnico.
- **Nueva consulta:** 1. vuelo u hotel · 2. qué pasó (opcional) · 3. pegar o subir la confirmación.
- **Resultado:** paso 1 confirmar datos · paso 2 mensaje editable para copiar · (hotel) buscar otros alojamientos, plegado.

## No hacer
- Decir que recomendamos o probamos un hotel: solo mostramos los que están cerca.
- Mostrar una fecha sin enlazar a la web del evento, o callar que la sede no es exacta.
- Usar logos o fotos de los eventos.
- Mostrar montos de ahorro o devolución como si fueran seguros: no están verificados.
- Presentar el ejemplo como un análisis real. Los datos inventados solo aparecen en `/demo` y van avisados.
- Testimonios, métricas o logos sin respaldo.
- Etiquetas en mayúsculas sobre los títulos, tarjetas inclinadas, más de una escena por página.

## Antes de entregar
Teclado y foco visible · etiquetas y errores junto al campo · lo escrito se conserva si algo falla · sin scroll horizontal a 375 / 768 / 1280 · estados vacío, cargando, error y resultado · aviso si no se pudo copiar.
