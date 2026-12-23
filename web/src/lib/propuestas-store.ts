import { neon } from "@neondatabase/serverless";
import type { Propuesta } from "./propuestas";

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}
/** Para que nadie llene la bandeja de team@ en un día. */
const POR_DIA = 25, POR_CORREO = 5;
export interface Guardada extends Propuesta { id: string; estado: "pendiente" | "aprobada" | "rechazada" }

/** null si hoy ya se llegó al tope. */
export async function guardarPropuesta(p: Propuesta): Promise<string | null> {
  const [fila] = await database()`
    INSERT INTO calendario_propuestas (nombre, categoria, inicio, fin, ciudad, iso, url, detalle, correo)
    SELECT ${p.nombre}, ${p.categoria}, ${p.inicio}, ${p.fin}, ${p.ciudad}, ${p.iso}, ${p.url}, ${p.detalle}, ${p.correo}
    WHERE (SELECT count(*) FROM calendario_propuestas WHERE creado > now() - interval '1 day') < ${POR_DIA}
      AND (SELECT count(*) FROM calendario_propuestas WHERE creado > now() - interval '1 day' AND correo = ${p.correo}) < ${POR_CORREO}
    RETURNING id`;
  return (fila as { id: string } | undefined)?.id ?? null;
}
export async function buscarPropuesta(id: string): Promise<Guardada | null> {
  const [f] = await database()`SELECT id, nombre, categoria, inicio, fin, ciudad, iso, url, detalle, correo, estado FROM calendario_propuestas WHERE id = ${id}`;
  return (f as Guardada | undefined) ?? null;
}
export async function revisarPropuesta(id: string, estado: "aprobada" | "rechazada" | "pendiente"): Promise<void> {
  await database()`UPDATE calendario_propuestas SET estado = ${estado}, revisado = now() WHERE id = ${id}`;
}
/** Las aprobadas que aún no pasan. Sin el correo de quien las mandó. */
export async function aprobadas(hoy: string): Promise<Omit<Propuesta, "correo">[]> {
  return (await database()`SELECT nombre, categoria, inicio, fin, ciudad, iso, url, detalle FROM calendario_propuestas WHERE estado = 'aprobada' AND fin >= ${hoy} ORDER BY inicio LIMIT 500`) as Omit<Propuesta, "correo">[];
}
