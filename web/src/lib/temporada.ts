import { diasFaltantes } from "./fechas";

/** Las carreras guardadas viven en el navegador: no hace falta cuenta. Para otro equipo, se comparte el enlace. */
const CLAVE = "luanna-temporada", MAX = 40;
const vale = (s: unknown): s is string => typeof s === "string" && /^[a-z0-9-]{1,140}$/.test(s);
export const limpiar = (x: unknown): string[] => [...new Set((Array.isArray(x) ? x : []).filter(vale))].slice(0, MAX);

export function leerTemporada(): string[] {
  try { return limpiar(JSON.parse(localStorage.getItem(CLAVE) ?? "[]")); } catch { return []; }
}
/** Devuelve false si el navegador no deja guardar. */
export function guardarTemporada(slugs: string[]): boolean {
  try { localStorage.setItem(CLAVE, JSON.stringify(limpiar(slugs))); return true; } catch { return false; }
}

export function falta(inicio: string, desde = new Date()): string {
  const d = diasFaltantes(inicio, desde);
  return d < 0 ? "En curso" : d === 0 ? "Es hoy" : d === 1 ? "Es mañana" : `Faltan ${d} días`;
}
