import datos from "../../data/eventos.json";
import type { Categoria, Evento } from "./eventos-types";

/**
 * El calendario es un archivo revisado a mano (data/eventos.json), no una base
 * de datos: se actualiza con `npm run eventos` y se publica con cada despliegue.
 */
const TODOS = datos as Evento[];

export const hoyISO = () => new Date().toISOString().slice(0, 10);

/** Solo lo que no ha terminado, de lo más próximo a lo más lejano. */
export function proximos(hoy = hoyISO(), categoria?: Categoria): Evento[] {
  return TODOS.filter((e) => e.fin >= hoy && (!categoria || e.categoria === categoria));
}

export function obtenerEvento(categoria: string, slug: string): Evento | null {
  return TODOS.find((e) => e.slug === slug && e.categoria === categoria) ?? null;
}

/** Otras del mismo deporte: primero las del mismo país y luego las de fecha más parecida. */
export function relacionados(evento: Evento, limite = 3, hoy = hoyISO()): Evento[] {
  const lejos = (e: Evento) => Math.abs(Date.parse(e.inicio) - Date.parse(evento.inicio)) + (e.iso === evento.iso ? 0 : 1e13);
  return proximos(hoy, evento.categoria).filter((e) => e.slug !== evento.slug).sort((a, b) => lejos(a) - lejos(b)).slice(0, limite);
}
