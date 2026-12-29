import { esCategoria, type Evento } from "./eventos-types";

/**
 * Las carreras que ya corriste. Se guardan con su nombre y lugar, porque el calendario
 * olvida cada carrera a los 90 días. Solo en este navegador.
 */
export type Corrida = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "iso">;
const CLAVE = "luanna-historial";
const vale = (x: unknown): x is Corrida => {
  const c = Object(x) as Record<string, unknown>;
  return ["slug", "nombre", "categoria", "inicio", "fin", "ciudad", "pais", "iso"].every((k) => typeof c[k] === "string") && /^[a-z0-9-]{1,140}$/.test(c.slug as string) && esCategoria(c.categoria as string) && /^20\d\d-\d\d-\d\d$/.test(c.inicio as string);
};
export function leerHistorial(): Corrida[] {
  try { const x = JSON.parse(localStorage.getItem(CLAVE) ?? "[]"); return Array.isArray(x) ? x.filter(vale) : []; } catch { return []; }
}
export function guardarHistorial(lista: Corrida[]): boolean {
  const unicas = [...new Map(lista.map((c) => [c.slug, c])).values()].sort((a, b) => b.inicio.localeCompare(a.inicio));
  try { localStorage.setItem(CLAVE, JSON.stringify(unicas.map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso })))); return true; } catch { return false; }
}
export const cifras = (l: Corrida[]) => ({ carreras: l.length, paises: new Set(l.map((c) => c.iso)).size, deportes: new Set(l.map((c) => c.categoria)).size });
