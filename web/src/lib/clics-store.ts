import { neon } from "@neondatabase/serverless";
import { ACCIONES, type Accion } from "./clics";

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no configurada");
  return neon(url);
}

export async function registrarClic(visita: string, accion: Accion, slug: string): Promise<void> {
  await database()`INSERT INTO calendario_clics (visita, accion, slug) VALUES (${visita}, ${accion}, ${slug}) ON CONFLICT DO NOTHING`;
}

export type Cuenta = Record<Accion, number>;
export interface ResumenClics { total: Cuenta; competencias: ({ slug: string } & Cuenta)[] }
const cero = () => Object.fromEntries(ACCIONES.map((a) => [a, 0])) as Cuenta;

export async function resumenClics(dias = 30, limite = 20): Promise<ResumenClics> {
  const sql = database();
  const [totales, filas] = await Promise.all([
    sql`SELECT accion, count(DISTINCT visita)::int AS n FROM calendario_clics WHERE creado > now() - make_interval(days => ${dias}) GROUP BY accion`,
    sql`SELECT slug, accion, count(*)::int AS n FROM calendario_clics WHERE slug <> '' AND creado > now() - make_interval(days => ${dias}) GROUP BY slug, accion`,
  ]);
  const total = cero();
  for (const r of totales) if (r.accion in total) total[r.accion as Accion] = r.n;
  const porSlug = new Map<string, { slug: string } & Cuenta>();
  for (const r of filas) {
    if (!(r.accion in total)) continue;
    const f = porSlug.get(r.slug) ?? { slug: r.slug as string, ...cero() };
    f[r.accion as Accion] = r.n;
    porSlug.set(r.slug, f);
  }
  return { total, competencias: [...porSlug.values()].sort((a, b) => b.hoteles + b.vuelos + b.mapa - (a.hoteles + a.vuelos + a.mapa) || b.ver - a.ver).slice(0, limite) };
}
