import { neon } from "@neondatabase/serverless";
import { buzon, type Aviso, type Estado } from "./avisos";

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}

/** Para que nadie use el formulario para molestar a otro ni agote los correos del día. */
const POR_CORREO = 5, POR_DIA = 80;

/** Activa el aviso. "ya" si estaba activo (no se le escribe otra vez) y "tope" si se llegó al límite del día. */
export async function apuntar(correo: string, slug: string, e: Estado): Promise<{ id: string } | "ya" | "tope"> {
  const sql = database();
  // Una a la vez, para que muchas a la vez no pasen el tope. La respuesta no delata si ese correo ya estaba apuntado.
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_avisos WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_avisos WHERE enviado > now() - interval '1 day' AND ${buzon(correo)} = (
          CASE WHEN split_part(correo, '@', 2) IN ('gmail.com', 'googlemail.com')
            THEN replace(split_part(split_part(correo, '@', 1), '+', 1), '.', '') || '@gmail.com'
            ELSE split_part(split_part(correo, '@', 1), '+', 1) || '@' || split_part(correo, '@', 2) END)) >= ${POR_CORREO} AS lleno
    ), nuevo AS (
      INSERT INTO calendario_avisos (correo, slug, inicio, abierta, recordado, confirmado)
      SELECT ${correo}, ${slug}, ${e.inicio}, ${e.abierta}, ${e.recordado}, now() FROM tope WHERE NOT lleno
      ON CONFLICT (correo, slug) DO UPDATE SET enviado = now(), confirmado = now(), inicio = EXCLUDED.inicio, abierta = EXCLUDED.abierta, recordado = EXCLUDED.recordado
        WHERE calendario_avisos.confirmado IS NULL
      RETURNING id
    )
    SELECT lleno, (SELECT id FROM nuevo) AS id FROM tope`], { isolationLevel: "ReadCommitted" });
  const { lleno, id } = filas[0] as { lleno: boolean; id: string | null };
  return lleno ? "tope" : id ? { id } : "ya";
}
export async function buscarAviso(id: string): Promise<{ slug: string } | null> {
  const r = await database()`SELECT slug FROM calendario_avisos WHERE id = ${id}`;
  return (r[0] as { slug: string }) ?? null;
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
