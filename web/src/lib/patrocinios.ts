import type { Categoria, Evento } from "./eventos-types";

/**
 * Espacios pagados. Se llenan a mano cuando alguien paga; vacíos, no se ve nada.
 * Nunca más de uno a la vez, siempre con su etiqueta, y nunca cambian el orden del resto.
 */
export interface Destacada { slug: string; desde: string; hasta: string }
export const DESTACADAS: Destacada[] = [];

/** Una carrera destacada, si toca: solo del deporte de la página y solo si aún no se corre. */
export function destacadaDe(eventos: Pick<Evento, "slug" | "categoria" | "inicio">[], hoy: string, deporte?: Categoria, lista = DESTACADAS): string | null {
  const vigentes = lista.filter((d) => d.desde <= hoy && d.hasta >= hoy && eventos.some((e) => e.slug === d.slug && e.inicio > hoy && (!deporte || e.categoria === deporte)));
  // Si hay varias pagadas, se turnan por día.
  return vigentes.length ? vigentes[Math.floor(Date.parse(hoy) / 864e5) % vigentes.length].slug : null;
}

/** Una marca en el correo del mes. `iso` la limita a un país. */
export interface Patrocinador { mes: string; iso?: string; nombre: string; texto: string; url: string }
export const PATROCINADORES: Patrocinador[] = [];
export const patrocinadorDe = (mes: string, iso: string, lista = PATROCINADORES) => lista.find((p) => p.mes === mes && p.iso === iso) ?? lista.find((p) => p.mes === mes && !p.iso) ?? null;
