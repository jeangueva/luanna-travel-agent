import incluidos from "../../data/eventos.json";
import { enlacePermitido, esCategoria, textoSano, type Categoria, type Evento } from "./eventos-types";

/**
 * El calendario vive en GitHub (web/data/eventos.json, rama main). Una tarea
 * diaria lo actualiza y el sitio lo lee de ahí, así que no hace falta desplegar
 * para ver fechas nuevas. Si GitHub no responde o el archivo llega mal, se usa
 * la copia incluida en el último despliegue.
 */
/** CALENDARIO_URL sirve para probar en local otros datos (una dirección inválida usa la copia incluida). */
const ORIGEN = process.env.CALENDARIO_URL || "https://raw.githubusercontent.com/jeangueva/luanna-travel-agent/main/web/data/eventos.json";
const VIGENCIA_MS = 30 * 60_000;
const MINIMO = 50;

const FECHA = /^20\d\d-\d\d-\d\d$/;
function esEvento(x: unknown): x is Evento {
  const e = x as Evento;
  return Boolean(e) && typeof e === "object" && typeof e.categoria === "string" && esCategoria(e.categoria)
    && /^[a-z0-9-]+$/.test(e.slug) && FECHA.test(e.inicio) && FECHA.test(e.fin) && e.fin >= e.inicio
    && [e.nombre, e.ciudad, e.pais].every(textoSano) && /^[A-Z]{2}$/.test(e.iso)
    && Math.abs(e.lat) <= 90 && Math.abs(e.lng) <= 180 && enlacePermitido(e.url, e.fuente)
    && (e.detalle === undefined || textoSano(e.detalle)) && (e.abierta === undefined || typeof e.abierta === "boolean")
    && (!e.mapa || e.mapa === "ciudad" || (Math.abs(e.mapa.lat - e.lat) < 0.05 && Math.abs(e.mapa.lng - e.lng) < 0.05))
    && (e.guia === undefined || [e.guia?.alt, e.guia?.max, e.guia?.min, e.guia?.lluvia].every(Number.isInteger))
    && (e.aeropuerto === null || (/^[A-Z]{3}$/.test(e.aeropuerto?.codigo) && textoSano(e.aeropuerto.nombre)));
}

/** Descarta filas mal formadas; si quedan muy pocas, el archivo entero no es de fiar. */
export function validarCalendario(datos: unknown): Evento[] {
  const filas = Array.isArray(datos) ? datos.filter(esEvento) : [];
  if (filas.length < MINIMO) throw new Error(`Calendario con solo ${filas.length} eventos válidos`);
  return filas;
}

let memoria: { filas: Evento[]; hasta: number } | null = null;

export async function calendario(): Promise<Evento[]> {
  if (memoria && memoria.hasta > Date.now()) return memoria.filas;
  let filas: Evento[], ms = VIGENCIA_MS;
  try {
    const r = await fetch(ORIGEN, { signal: AbortSignal.timeout(4000), next: { revalidate: 1800 } } as RequestInit);
    if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
    filas = validarCalendario(await r.json());
  } catch (e) {
    console.warn("calendario:", e instanceof Error ? e.message : e);
    filas = memoria?.filas ?? (incluidos as Evento[]);
    ms = 5 * 60_000; // Se reintenta pronto, pero no en cada visita.
  }
  memoria = { filas, hasta: Date.now() + ms };
  return filas;
}

export const hoyISO = () => new Date().toISOString().slice(0, 10);

/** Solo lo que aún no empieza, de lo más próximo a lo más lejano. */
export function proximos(lista: Evento[], hoy = hoyISO(), categoria?: Categoria): Evento[] {
  return lista.filter((e) => e.inicio >= hoy && (!categoria || e.categoria === categoria));
}

export function obtenerEvento(lista: Evento[], categoria: string, slug: string): Evento | null {
  return lista.find((e) => e.slug === slug && e.categoria === categoria) ?? null;
}
