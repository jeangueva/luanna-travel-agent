import { neon } from "@neondatabase/serverless";
import { buzon } from "./avisos";
import { huella, POR_BUZON, POR_DIA } from "./envios";
import type { Estrellas, Resumen } from "./notas";
import { MAX_TEMPORADA } from "./temporada";

/** Temporada, correo del mes y calificaciones (ver migrations/011_temporada_mensual_notas.sql). */
function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}
/** Países por persona en el correo del mes. */
const POR_CORREO = 5;
type Alta = { id: string } | "ya" | "tope";
const leer = (f: unknown): Alta => { const { lleno, id } = f as { lleno: boolean; id: string | null }; return id ? { id } : lleno ? "tope" : "ya"; };
const LECTURA = { isolationLevel: "ReadCommitted" } as const;

// ── Mis carreras ──
/** Crea la temporada o vuelve a dar su enlace. Si ya existía no se toca: solo quien tiene el enlace puede cambiarla. */
export async function pedirTemporada(correo: string, slugs: string[]): Promise<Alta> {
  const sql = database(), b = buzon(correo), h = huella(correo), lista = JSON.stringify(slugs);
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON} AS lleno
    ), fila AS (
      INSERT INTO calendario_temporadas (correo, buzon, slugs) SELECT ${correo}, ${b}, ${lista}::jsonb FROM tope WHERE NOT lleno
      ON CONFLICT (correo) DO UPDATE SET enviado = now() WHERE calendario_temporadas.enviado < now() - interval '10 minutes'
      RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM fila
    )
    SELECT lleno, (SELECT id FROM fila) AS id FROM tope`], LECTURA);
  return leer(filas[0]);
}
/** Suma y quita en un solo paso, para que dos equipos a la vez no se pisen. null si la temporada ya no existe. */
export async function sincronizar(id: string, mas: string[], menos: string[]): Promise<string[] | null> {
  const [f] = await database()`
    UPDATE calendario_temporadas SET abierta = coalesce(abierta, now()), slugs = coalesce((
      SELECT jsonb_agg(x ORDER BY o) FROM (
        SELECT x, min(o) AS o FROM (
          SELECT x, o FROM jsonb_array_elements_text(slugs) WITH ORDINALITY AS a(x, o)
          UNION ALL SELECT x, 1000 + o FROM jsonb_array_elements_text(${JSON.stringify(mas)}::jsonb) WITH ORDINALITY AS b(x, o)
        ) t WHERE x NOT IN (SELECT jsonb_array_elements_text(${JSON.stringify(menos)}::jsonb))
        GROUP BY x ORDER BY o DESC LIMIT ${MAX_TEMPORADA}
      ) u), '[]'::jsonb)
    WHERE id = ${id} RETURNING slugs`;
  return f ? (f.slugs as string[]) : null;
}

// ── Correo del mes ──
export async function apuntarMensual(correo: string, iso: string, mes: string): Promise<Alta> {
  const sql = database(), b = buzon(correo), h = huella(correo);
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON}
        OR (SELECT count(*) FROM calendario_mensual WHERE buzon = ${b}) >= ${POR_CORREO} AS lleno
    ), fila AS (
      INSERT INTO calendario_mensual (correo, buzon, iso, mes) SELECT ${correo}, ${b}, ${iso}, ${mes} FROM tope WHERE NOT lleno
      ON CONFLICT (correo, iso) DO NOTHING RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM fila
    )
    SELECT lleno, (SELECT id FROM fila) AS id FROM tope`], LECTURA);
  return leer(filas[0]);
}
export interface Mensual { id: string; correo: string; iso: string }
export async function mensualesPendientes(mes: string, limite: number): Promise<Mensual[]> {
  return (await database()`SELECT id, correo, iso FROM calendario_mensual WHERE mes < ${mes} ORDER BY creado, id LIMIT ${limite}`) as Mensual[];
}
export async function anotarMensuales(ids: string[], mes: string): Promise<void> {
  if (ids.length) await database()`UPDATE calendario_mensual SET mes = ${mes} WHERE id IN (SELECT x::uuid FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) x)`;
}
/** Anota las que acaban de abrir inscripción. La primera vez ninguna cuenta como recién abierta. */
export async function anotarAbiertas(slugs: string[]): Promise<Map<string, number>> {
  const sql = database();
  await sql`UPDATE calendario_vistos SET abierta = CASE WHEN EXISTS (SELECT 1 FROM calendario_vistos WHERE abierta IS NOT NULL) THEN now() ELSE '2000-01-01' END
    WHERE abierta IS NULL AND slug IN (SELECT jsonb_array_elements_text(${JSON.stringify(slugs)}::jsonb))`;
  return new Map(((await sql`SELECT slug, abierta FROM calendario_vistos WHERE abierta IS NOT NULL`) as { slug: string; abierta: string }[]).map((f) => [f.slug, new Date(f.abierta).getTime()]));
}

// ── Calificaciones ──
export async function guardarNota(correo: string, serie: string, slug: string, e: Estrellas): Promise<Alta> {
  const sql = database(), b = buzon(correo), h = huella(correo);
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON} AS lleno
    ), fila AS (
      INSERT INTO calendario_notas (serie, slug, correo, buzon, organizacion, recorrido, hidratacion)
      SELECT ${serie}, ${slug}, ${correo}, ${b}, ${e.organizacion}, ${e.recorrido}, ${e.hidratacion} FROM tope WHERE NOT lleno RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM fila
    )
    SELECT lleno, (SELECT id FROM fila) AS id FROM tope`], LECTURA);
  return leer(filas[0]);
}
export interface Nota extends Estrellas { slug: string; confirmada: string | null }
export async function buscarNota(id: string): Promise<Nota | null> {
  return ((await database()`SELECT slug, organizacion, recorrido, hidratacion, confirmada FROM calendario_notas WHERE id = ${id}`)[0] as Nota | undefined) ?? null;
}
/** La nueva reemplaza a la que esa persona ya tenía publicada en la misma carrera. */
export async function confirmarNota(id: string): Promise<void> {
  const sql = database();
  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(7011)`,
    sql`DELETE FROM calendario_notas v USING calendario_notas n WHERE n.id = ${id} AND n.confirmada IS NULL AND v.id <> n.id AND v.buzon = n.buzon AND v.serie = n.serie AND v.confirmada IS NOT NULL`,
    sql`UPDATE calendario_notas SET confirmada = now() WHERE id = ${id} AND confirmada IS NULL`,
  ], LECTURA);
}
export async function borrarNota(id: string): Promise<void> { await database()`DELETE FROM calendario_notas WHERE id = ${id}`; }
export async function resumenNotas(serie: string): Promise<Resumen | null> {
  const [f] = await database()`SELECT count(*)::int AS n, avg(organizacion)::float AS organizacion, avg(recorrido)::float AS recorrido, avg(hidratacion)::float AS hidratacion FROM calendario_notas WHERE serie = ${serie} AND confirmada IS NOT NULL`;
  const r = f as Omit<Resumen, "general">;
  return r.n ? { ...r, general: (r.organizacion + r.recorrido + r.hidratacion) / 3 } : null;
}

/** Lo que nadie confirmó en una semana no se guarda, ni el registro de envíos más de 2 días. */
export async function limpiarSinConfirmar(): Promise<void> {
  const sql = database();
  await Promise.all([
    sql`DELETE FROM calendario_temporadas WHERE abierta IS NULL AND enviado < now() - interval '7 days'`,
    sql`DELETE FROM calendario_notas WHERE confirmada IS NULL AND creado < now() - interval '7 days'`,
    sql`DELETE FROM calendario_envios WHERE enviado < now() - interval '2 days'`,
  ]);
}
