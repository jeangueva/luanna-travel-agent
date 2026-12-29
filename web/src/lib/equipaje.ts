import { ALTA, CON_BICI } from "./afiliados";
import type { Categoria, Evento } from "./eventos-types";

/** buscar = qué escribir en la tienda. Sin él, no es algo que se compre (o no conviene estrenarlo). */
export interface Cosa { id: string; nombre: string; nota?: string; buscar?: string }
export interface Grupo { titulo: string; cosas: Cosa[] }

const ZAPATILLAS = { id: "zapatillas", nombre: "Zapatillas ya usadas", nota: "No estrenes el día de la carrera." };
const GELES = { id: "geles", nombre: "Geles que ya probaste", buscar: "geles energéticos running" };
const CREMA = { id: "roces", nombre: "Crema contra roces", buscar: "crema antirozaduras deporte" };
const PORTA = { id: "porta", nombre: "Porta número", buscar: "cinturón porta dorsal" };
const RELOJ = { id: "reloj", nombre: "Reloj y su cargador" };
const LENTES = { id: "lentes", nombre: "Lentes de natación, y unos de repuesto", buscar: "gafas natación aguas abiertas" };
const TRAJE = { id: "neopreno", nombre: "Traje de neopreno", nota: "Revisa si lo permiten o lo exigen.", buscar: "traje neopreno triatlón natación" };
const CASCO = { id: "casco", nombre: "Casco", nota: "Sin casco no te dejan salir." };
const REPARAR = { id: "reparar", nombre: "Cámaras, inflador y herramienta", nota: "Los cartuchos de CO₂ tienen límites en el avión.", buscar: "kit reparación bicicleta ruta" };
const ZAPATOS_BICI = { id: "zapatos-bici", nombre: "Zapatos y pedales de la bici" };

const POR_DEPORTE: Record<Categoria, Cosa[]> = {
  running: [ZAPATILLAS, { id: "ropa", nombre: "Ropa y medias ya probadas" }, PORTA, GELES, CREMA, RELOJ],
  trail: [{ ...ZAPATILLAS, nombre: "Zapatillas de trail ya usadas" }, { id: "chaleco", nombre: "Chaleco de hidratación", buscar: "chaleco hidratación trail running" }, { id: "obligatorio", nombre: "Material obligatorio", nota: "Mira la lista en la web oficial." }, { id: "frontal", nombre: "Linterna frontal y pilas", buscar: "linterna frontal trail running" }, GELES, CREMA, RELOJ],
  natacion: [LENTES, { ...TRAJE, buscar: "traje neopreno aguas abiertas" }, { id: "boya", nombre: "Boya de seguridad", buscar: "boya natación aguas abiertas" }, { id: "gorro", nombre: "Gorro", nota: "Muchas te dan uno." }, CREMA, { id: "toalla", nombre: "Toalla y ropa seca" }],
  ciclismo: [CASCO, ZAPATOS_BICI, REPARAR, { id: "luces", nombre: "Luces", buscar: "luces bicicleta recargables" }, { ...GELES, buscar: "geles energéticos ciclismo" }, { id: "badana", nombre: "Culotte y crema para la badana", buscar: "crema badana ciclismo" }],
  triatlon: [LENTES, TRAJE, CASCO, ZAPATOS_BICI, ZAPATILLAS, { ...PORTA, buscar: "cinturón porta dorsal triatlón" }, REPARAR, GELES],
  duatlon: [ZAPATILLAS, CASCO, ZAPATOS_BICI, PORTA, REPARAR, GELES],
  acuatlon: [LENTES, TRAJE, ZAPATILLAS, PORTA, CREMA],
  acuabike: [LENTES, TRAJE, CASCO, ZAPATOS_BICI, REPARAR, GELES],
  hyrox: [{ ...ZAPATILLAS, nota: "Con buen agarre, para empujar el trineo." }, { id: "ropa", nombre: "Ropa cómoda ya probada" }, { id: "rodilleras", nombre: "Medias altas o rodilleras", nota: "Protegen en las zancadas.", buscar: "rodilleras entrenamiento funcional" }, { id: "botella", nombre: "Botella de agua", buscar: "botella agua deporte" }, GELES],
};

function porClima(e: Pick<Evento, "categoria" | "guia">, real: boolean): Cosa[] {
  const g = e.guia, techo = e.categoria === "hyrox";
  if (!g) return [];
  const lista: (Cosa | false)[] = [
    !techo && (g.max >= 24 || g.alt >= ALTA) && { id: "sol", nombre: "Protector solar y gorra", nota: g.alt >= ALTA ? "En altura el sol quema más." : real ? `Se esperan ${g.max} °C.` : "Hace calor en esa época.", buscar: "protector solar deporte resistente al agua" },
    !techo && g.max >= 28 && { id: "sales", nombre: "Sales de hidratación", nota: `${real ? "Va a llegar" : "Suele llegar"} a ${g.max} °C.`, buscar: "sales hidratación electrolitos deporte" },
    !techo && g.min <= 8 && { id: "abrigo", nombre: "Guantes y manga larga", nota: `${real ? "Va a bajar" : "Suele bajar"} a ${g.min} °C.`, buscar: "guantes running térmicos" },
    !techo && g.lluvia >= 100 && { id: "lluvia", nombre: "Cortaviento impermeable", nota: real ? "Se espera lluvia." : "Es época de lluvia.", buscar: "chaqueta impermeable running ligera" },
    techo && g.max <= 8 && { id: "abrigo", nombre: "Abrigo para la espera", nota: "Adentro compites sin frío; afuera no." },
  ];
  return lista.filter((x): x is Cosa => Boolean(x));
}

/** Lista corta para una carrera. Lo que toca por clima sale solo cuando toca. */
export function equipaje(e: Pick<Evento, "categoria" | "guia">, /** El clima ya es el del pronóstico. */ real = false): Grupo[] {
  return [
    { titulo: "Para la carrera", cosas: POR_DEPORTE[e.categoria] },
    { titulo: "Por el clima", cosas: porClima(e, real) },
    { titulo: "Para el viaje", cosas: [
      { id: "documento", nombre: "Documento o pasaporte" },
      { id: "inscripcion", nombre: "Inscripción y certificado médico", nota: "Si la carrera lo pide." },
      ...(CON_BICI.includes(e.categoria) ? [{ id: "maleta-bici", nombre: "Maleta para la bici", buscar: "maleta transporte bicicleta avión" }] : []),
      { id: "mano", nombre: "Zapatillas y ropa de carrera en la mano", nota: "Por si se pierde la maleta." },
    ] },
  ].filter((g) => g.cosas.length);
}
export const cosasDe = (categoria: Categoria) => POR_DEPORTE[categoria];

const CLAVE = "luanna-equipaje";
type Marcadas = Record<string, string[]>;
function todo(): Marcadas { try { return Object(JSON.parse(localStorage.getItem(CLAVE) ?? "{}")) as Marcadas; } catch { return {}; } }
export function leerEquipaje(slug: string): string[] { const x = todo()[slug]; return Array.isArray(x) ? x.filter((i) => typeof i === "string") : []; }
export function guardarEquipaje(slug: string, ids: string[]): void {
  // Solo las 20 últimas carreras.
  const { [slug]: _, ...otras } = todo();
  try { localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries([...Object.entries(otras), [slug, ids]].slice(-20)))); } catch { /* Se marca igual, sin recordarlo. */ }
}
