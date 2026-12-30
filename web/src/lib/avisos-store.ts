import { neon } from "@neondatabase/serverless";
import { buzon, DESDE_FINAL, type Aviso, type Estado } from "./avisos";
import type { Filtro } from "./busquedas";
import { sumarDias } from "./fechas";
import { huella, POR_BUZON, POR_DIA } from "./envios";

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}

/** Activa el aviso. "ya" si estaba activo (no se le escribe otra vez) y "tope" si se llegó al límite del día. */
export async function apuntar(correo: string, slug: string, e: Estado): Promise<{ id: string } | "ya" | "tope"> {
  const sql = database(), h = huella(correo);
  // Una a la vez, para que muchas a la vez no pasen el tope. La respuesta no delata si ese correo ya estaba apuntado.
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON} AS lleno
    ), nuevo AS (
      INSERT INTO calendario_avisos (correo, slug, inicio, abierta, recordado, confirmado)
      SELECT ${correo}, ${slug}, ${e.inicio}, ${e.abierta}, ${e.recordado}, now() FROM tope WHERE NOT lleno
      ON CONFLICT (correo, slug) DO UPDATE SET enviado = now(), confirmado = now(), inicio = EXCLUDED.inicio, abierta = EXCLUDED.abierta, recordado = EXCLUDED.recordado
        WHERE calendario_avisos.confirmado IS NULL
      RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM nuevo
    )
    SELECT lleno, (SELECT id FROM nuevo) AS id FROM tope`], { isolationLevel: "ReadCommitted" });
  const { lleno, id } = filas[0] as { lleno: boolean; id: string | null };
  return lleno ? "tope" : id ? { id } : "ya";
}
type Nuevo = { id: string } | "ya" | "tope";
const leerAlta = (f: { lleno: boolean; id: string | null }): Nuevo => (f.lleno ? "tope" : f.id ? { id: f.id } : "ya");

/** Guarda la búsqueda. Si ese correo ya sigue otras, se suma a ellas (se quedan las 5 últimas) y no se le escribe. */
export async function apuntarBusqueda(correo: string, f: Filtro, origen: string): Promise<Nuevo> {
  // Si el correo ya tiene búsquedas, no se tocan: solo quien tiene el enlace
  // privado puede cambiarlas, pausarlas o reactivarlas.
  const sql = database(), b = buzon(correo), h = huella(correo), uno = JSON.stringify([f]);
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON} AS lleno
    ), nueva AS (
      INSERT INTO calendario_busquedas (correo, buzon, filtros, origen)
      SELECT ${correo}, ${b}, ${uno}::jsonb, ${origen} FROM tope WHERE NOT lleno AND NOT EXISTS (SELECT 1 FROM calendario_busquedas WHERE correo = ${correo})
      RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM nueva
    )
    SELECT lleno, (SELECT id FROM nueva) AS id FROM tope`], { isolationLevel: "ReadCommitted" });
  return leerAlta(filas[0] as { lleno: boolean; id: string | null });
}

/** Sigue el precio del vuelo a una competencia desde una ciudad. */
export async function apuntarVuelo(correo: string, slug: string, origen: string, usd: number): Promise<Nuevo> {
  const sql = database(), b = buzon(correo), h = huella(correo);
  const [, filas] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(7007)`, sql`
    WITH tope AS (
      SELECT (SELECT count(*) FROM calendario_envios WHERE enviado > now() - interval '1 day') >= ${POR_DIA}
        OR (SELECT count(*) FROM calendario_envios WHERE buzon = ${h} AND enviado > now() - interval '1 day') >= ${POR_BUZON} AS lleno
    ), nuevo AS (
      INSERT INTO calendario_vuelos (correo, buzon, slug, origen, usd) SELECT ${correo}, ${b}, ${slug}, ${origen}, ${usd} FROM tope WHERE NOT lleno
      ON CONFLICT (correo, slug, origen) DO NOTHING RETURNING id
    ), envio AS (
      INSERT INTO calendario_envios (buzon) SELECT ${h} FROM nuevo
    )
    SELECT lleno, (SELECT id FROM nuevo) AS id FROM tope`], { isolationLevel: "ReadCommitted" });
  return leerAlta(filas[0] as { lleno: boolean; id: string | null });
}

export type Guardado = { tipo: "competencia"; slug: string } | { tipo: "busqueda"; filtros: Filtro[]; origen: string; pausada: boolean } | { tipo: "vuelo"; slug: string; origen: string } | { tipo: "temporada"; n: number } | { tipo: "mensual"; iso: string };
export async function buscarAviso(id: string): Promise<Guardado | null> {
  const sql = database();
  const [a, b, v, t, m] = await Promise.all([
    sql`SELECT slug FROM calendario_avisos WHERE id = ${id}`,
    sql`SELECT filtros, origen, pausada FROM calendario_busquedas WHERE id = ${id}`,
    sql`SELECT slug, origen FROM calendario_vuelos WHERE id = ${id}`,
    sql`SELECT jsonb_array_length(slugs) AS n FROM calendario_temporadas WHERE id = ${id}`,
    sql`SELECT iso FROM calendario_mensual WHERE id = ${id}`,
  ]);
  if (a[0]) return { tipo: "competencia", ...(a[0] as { slug: string }) };
  if (b[0]) return { tipo: "busqueda", ...(b[0] as { filtros: Filtro[]; origen: string; pausada: boolean }) };
  if (t[0]) return { tipo: "temporada", ...(t[0] as { n: number }) };
  if (m[0]) return { tipo: "mensual", ...(m[0] as { iso: string }) };
  return v[0] ? { tipo: "vuelo", ...(v[0] as { slug: string; origen: string }) } : null;
}
export async function borrarAviso(id: string): Promise<void> {
  const sql = database();
  await Promise.all([sql`DELETE FROM calendario_avisos WHERE id = ${id}`, sql`DELETE FROM calendario_busquedas WHERE id = ${id}`, sql`DELETE FROM calendario_vuelos WHERE id = ${id}`,
    sql`DELETE FROM calendario_temporadas WHERE id = ${id}`, sql`DELETE FROM calendario_mensual WHERE id = ${id}`]);
}
export async function pausarBusqueda(id: string, pausada: boolean): Promise<void> {
  // Al volver no se le cuenta todo lo que pasó mientras no quería correos.
  await database()`UPDATE calendario_busquedas SET desde = CASE WHEN pausada AND NOT ${pausada} THEN now() ELSE desde END, pausada = ${pausada} WHERE id = ${id}`;
}
/** Quita una búsqueda; con la última se va también el correo. */
export async function quitarFiltro(id: string, f: Filtro): Promise<void> {
  const sql = database(), uno = JSON.stringify(f);
  await sql.transaction([
    sql`UPDATE calendario_busquedas SET filtros = coalesce((SELECT jsonb_agg(x) FROM jsonb_array_elements(filtros) x WHERE x <> ${uno}::jsonb), '[]'::jsonb) WHERE id = ${id}`,
    sql`DELETE FROM calendario_busquedas WHERE id = ${id} AND filtros = '[]'::jsonb`,
  ]);
}

/** Anota las competencias que no conocía. La primera vez ninguna cuenta como nueva. */
export async function anotarVistos(slugs: string[]): Promise<Map<string, number>> {
  const sql = database();
  await sql`INSERT INTO calendario_vistos (slug, visto) SELECT x, CASE WHEN EXISTS (SELECT 1 FROM calendario_vistos) THEN now() ELSE '2000-01-01' END FROM jsonb_array_elements_text(${JSON.stringify(slugs)}::jsonb) x ON CONFLICT DO NOTHING`;
  return new Map(((await sql`SELECT slug, visto FROM calendario_vistos`) as { slug: string; visto: string }[]).map((f) => [f.slug, new Date(f.visto).getTime()]));
}
export interface Busqueda { id: string; correo: string; filtros: Filtro[]; origen: string; desde: string }
export async function busquedasListas(): Promise<Busqueda[]> {
  return (await database()`SELECT id, correo, filtros, origen, desde FROM calendario_busquedas WHERE NOT pausada AND proximo <= now() ORDER BY proximo`) as Busqueda[];
}
export async function anotarBusquedas(ids: string[], cuando: Date): Promise<void> {
  await database()`UPDATE calendario_busquedas SET desde = ${cuando.toISOString()}, proximo = now() + interval '14 days' WHERE id IN (SELECT x::uuid FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) x)`;
}
export interface VueloSeguido { id: string; correo: string; slug: string; origen: string; usd: number; proximo: string }
/** Las rutas que llevan más tiempo sin mirarse. */
export async function vuelosPorRevisar(rutas: number): Promise<VueloSeguido[]> {
  return (await database()`SELECT id, correo, slug, origen, usd, proximo FROM calendario_vuelos WHERE (slug, origen) IN (SELECT slug, origen FROM calendario_vuelos GROUP BY slug, origen ORDER BY min(revisado) LIMIT ${rutas})`) as VueloSeguido[];
}
/** `usd` solo viene si se le avisó: pasa a ser el precio que conoce. */
export async function anotarVuelos(filas: { id: string; usd: number | null }[]): Promise<void> {
  await database()`UPDATE calendario_vuelos v SET revisado = now(), usd = coalesce(x.usd, v.usd), proximo = CASE WHEN x.usd IS NULL THEN v.proximo ELSE now() + interval '3 days' END
    FROM jsonb_to_recordset(${JSON.stringify(filas)}::jsonb) AS x(id uuid, usd integer) WHERE v.id = x.id`;
}
export async function borrarVuelosViejos(slugs: string[]): Promise<void> {
  if (slugs.length) await database()`DELETE FROM calendario_vuelos WHERE slug NOT IN (SELECT jsonb_array_elements_text(${JSON.stringify(slugs)}::jsonb))`;
}
export async function avisosConfirmados(): Promise<Aviso[]> {
  return (await database()`SELECT id, correo, slug, inicio, abierta, recordado, creado FROM calendario_avisos WHERE confirmado IS NOT NULL ORDER BY creado`) as Aviso[];
}
export async function anotarEnviados(filas: ({ id: string } & Estado)[]): Promise<void> {
  await database()`
    UPDATE calendario_avisos a SET inicio = x.inicio, abierta = x.abierta, recordado = x.recordado
    FROM jsonb_to_recordset(${JSON.stringify(filas)}::jsonb) AS x(id uuid, inicio text, abierta boolean, recordado integer)
    WHERE a.id = x.id`;
}
/** El correo del final es el último: con él se va el aviso. */
export async function borrarAvisos(ids: string[]): Promise<void> {
  await database()`DELETE FROM calendario_avisos WHERE id IN (SELECT x::uuid FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) x)`;
}
/** Nadie se queda en la lista más de lo necesario. Los 20 días cubren las competencias largas y la semana del correo final. */
export async function limpiarAvisos(hoy: string): Promise<void> {
  await database()`DELETE FROM calendario_avisos WHERE inicio < ${sumarDias(hoy, -20)} OR (inicio < ${hoy} AND creado < ${DESDE_FINAL}) OR (confirmado IS NULL AND enviado < now() - interval '7 days')`;
}
export async function contarAvisos(): Promise<{ slug: string; n: number }[]> {
  return (await database()`SELECT slug, count(*)::int AS n FROM calendario_avisos WHERE confirmado IS NOT NULL GROUP BY slug ORDER BY n DESC, slug LIMIT 20`) as { slug: string; n: number }[];
}
