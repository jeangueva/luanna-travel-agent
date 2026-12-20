import { neon } from "@neondatabase/serverless";
import { buzon, type Aviso, type Estado } from "./avisos";

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}

/** Para que nadie use el formulario para molestar a otro ni agote los correos del día. */
const POR_CORREO = 5, POR_DIA = 80;

/** El id si toca enviar la confirmación; null si ya está confirmado, se envió hace poco o se llegó al tope. */
export async function apuntar(correo: string, slug: string, e: Estado): Promise<string | null> {
  const r = await database()`
    INSERT INTO calendario_avisos (correo, slug, inicio, abierta, recordado)
    SELECT ${correo}, ${slug}, ${e.inicio}, ${e.abierta}, ${e.recordado}
    WHERE (SELECT count(*) FROM calendario_avisos WHERE enviado > now() - interval '1 day') < ${POR_DIA}
      AND (SELECT count(*) FROM calendario_avisos WHERE enviado > now() - interval '1 day' AND ${buzon(correo)} = (
        CASE WHEN split_part(correo, '@', 2) IN ('gmail.com', 'googlemail.com')
          THEN replace(split_part(split_part(correo, '@', 1), '+', 1), '.', '') || '@gmail.com'
          ELSE split_part(split_part(correo, '@', 1), '+', 1) || '@' || split_part(correo, '@', 2) END)) < ${POR_CORREO}
    ON CONFLICT (correo, slug) DO UPDATE SET enviado = now(), inicio = EXCLUDED.inicio, abierta = EXCLUDED.abierta, recordado = EXCLUDED.recordado
      WHERE calendario_avisos.confirmado IS NULL AND calendario_avisos.enviado < now() - interval '1 hour'
    RETURNING id`;
  return r[0]?.id ?? null;
}
export async function buscarAviso(id: string): Promise<{ slug: string; confirmado: boolean } | null> {
  const r = await database()`SELECT slug, confirmado IS NOT NULL AS confirmado FROM calendario_avisos WHERE id = ${id}`;
  return (r[0] as { slug: string; confirmado: boolean }) ?? null;
}
export async function confirmarAviso(id: string): Promise<void> {
  await database()`UPDATE calendario_avisos SET confirmado = coalesce(confirmado, now()) WHERE id = ${id}`;
}
export async function borrarAviso(id: string): Promise<void> {
  await database()`DELETE FROM calendario_avisos WHERE id = ${id}`;
}
export async function avisosConfirmados(): Promise<Aviso[]> {
  return (await database()`SELECT id, correo, slug, inicio, abierta, recordado FROM calendario_avisos WHERE confirmado IS NOT NULL ORDER BY creado`) as Aviso[];
}
export async function anotarEnviados(filas: ({ id: string } & Estado)[]): Promise<void> {
  await database()`
    UPDATE calendario_avisos a SET inicio = x.inicio, abierta = x.abierta, recordado = x.recordado
    FROM jsonb_to_recordset(${JSON.stringify(filas)}::jsonb) AS x(id uuid, inicio text, abierta boolean, recordado integer)
    WHERE a.id = x.id`;
}
/** Nadie se queda en la lista más de lo necesario. */
export async function limpiarAvisos(hoy: string): Promise<void> {
  await database()`DELETE FROM calendario_avisos WHERE inicio < ${hoy} OR (confirmado IS NULL AND enviado < now() - interval '7 days')`;
}
export async function contarAvisos(): Promise<{ slug: string; n: number }[]> {
  return (await database()`SELECT slug, count(*)::int AS n FROM calendario_avisos WHERE confirmado IS NOT NULL GROUP BY slug ORDER BY n DESC, slug LIMIT 20`) as { slug: string; n: number }[];
}
