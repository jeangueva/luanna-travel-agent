import { metasDe, METAS } from "./entrenamiento";
import type { Categoria } from "./eventos-types";

export type Unidad = "km" | "100m" | "kmh";
export interface Distancia { nombre: string; km: number; minutos: number }
const KM: Record<string, number> = { "21k": 21.0975, "42k": 42.195 };
const MIN: Record<string, number> = { "5k": 30, "10k": 60, "21k": 120, "42k": 240, "20k-trail": 180, "50k-trail": 540 };

/** Distancias para elegir. Vacío = solo se pregunta el tiempo. */
export function distancias(categoria: Categoria, detalle = ""): Distancia[] {
  if (categoria === "running" || categoria === "trail") return metasDe(categoria, detalle).map((m) => ({ nombre: METAS[m].nombre.replace(" de trail", ""), km: KM[m] ?? METAS[m].km, minutos: MIN[m] }));
  if (categoria === "natacion") return [[1.5, 35], [3, 70], [5, 120], [10, 230]].map(([km, minutos]) => ({ nombre: `${String(km).replace(".", ",")} km`, km, minutos }));
  if (categoria === "ciclismo") return [[50, 120], [100, 240], [150, 360]].map(([km, minutos]) => ({ nombre: `${km} km`, km, minutos }));
  return [];
}
export const unidadDe = (c: Categoria): Unidad => (c === "natacion" ? "100m" : c === "ciclismo" ? "kmh" : "km");

export const reloj = (segundos: number) => {
  const s = Math.round(segundos), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), dos = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${dos(m)}:${dos(s % 60)}` : `${m}:${dos(s % 60)}`;
};
export function ritmo(km: number, minutos: number, unidad: Unidad): string {
  if (unidad === "kmh") return `${(km / (minutos / 60)).toFixed(1).replace(".", ",")} km/h`;
  return unidad === "100m" ? `${reloj((minutos * 60) / (km * 10))} cada 100 m` : `${reloj((minutos * 60) / km)} por km`;
}
/** Por dónde deberías pasar y a qué hora, a ritmo parejo. */
export function pasos(km: number, minutos: number): { km: string; tiempo: string }[] {
  const cada = km <= 5 ? 1 : km <= 10 ? 2 : km <= 22 ? 5 : 10;
  const puntos = Array.from({ length: Math.ceil(km / cada) - 1 }, (_, i) => (i + 1) * cada);
  return [...puntos, km].map((p) => ({ km: p === km ? "Meta" : `Km ${p}`, tiempo: reloj((minutos * 60 * p) / km) }));
}

export interface Nutricion { /** gramos de carbohidratos por hora, null si no hace falta */ carbos: [number, number] | null; geles: [number, number]; agua: [number, number] }
/** Rangos generales de nutrición deportiva. Un gel típico trae unos 25 g. */
export function nutricion(minutos: number): Nutricion {
  const h = minutos / 60, carbos: Nutricion["carbos"] = minutos < 75 ? null : minutos <= 150 ? [30, 60] : [60, 90];
  return { carbos, geles: carbos ? [Math.round((carbos[0] * h) / 25), Math.round((carbos[1] * h) / 25)] : [0, 0], agua: [400, 800] };
}
