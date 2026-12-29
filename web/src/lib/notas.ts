/** Calificaciones de una carrera (ver migrations/011_temporada_mensual_notas.sql). */
export const ASPECTOS = [["organizacion", "Organización"], ["recorrido", "Recorrido"], ["hidratacion", "Hidratación"]] as const;
export type Aspecto = (typeof ASPECTOS)[number][0];
export type Estrellas = Record<Aspecto, number>;
export interface Resumen extends Estrellas { n: number; general: number }
/** Con menos, una sola persona movería el promedio. */
export const MINIMO = 3;

/** La misma carrera cada año: "maraton-lima-42k-2027" → "maraton-lima-42k". */
export const serieDe = (slug: string) => slug.replace(/-20\d\d(-\d\d-\d\d)?$/, "");

export function validarEstrellas(x: unknown): Estrellas {
  const o = Object(x) as Record<string, unknown>;
  for (const [k] of ASPECTOS) if (!Number.isInteger(o[k]) || (o[k] as number) < 1 || (o[k] as number) > 5) throw new Error("Pon de 1 a 5 estrellas en las tres.");
  return { organizacion: o.organizacion as number, recorrido: o.recorrido as number, hidratacion: o.hidratacion as number };
}
