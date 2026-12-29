import type { Evento } from "./eventos-types";

/** Un día en la sede: °C, mm en el día y viento en km/h. */
export interface Pronostico { dia: string; min: number; max: number; lluvia: number; viento: number }

export const fraseLluvia = (mm: number) => (mm < 1 ? "No se espera lluvia" : mm < 5 ? "Puede llover un poco" : mm < 20 ? "Se espera lluvia" : "Se espera lluvia fuerte");

/** El evento con el clima de ese día en vez del habitual. `guia.lluvia` es de todo el mes: 100 es "época de lluvia". */
export function conPronostico<T extends Pick<Evento, "guia">>(e: T, p: Pronostico | null): T {
  return p && e.guia ? { ...e, guia: { ...e.guia, min: p.min, max: p.max, lluvia: p.lluvia >= 5 ? 100 : 0 } } : e;
}
