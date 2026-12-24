import { crearPlan, metasDe, NIVELES, planIcs, type Nivel } from "@/lib/entrenamiento";
import { calendario, hoyISO } from "@/lib/eventos";

/** ?c=slug&meta=21k&nivel=empiezo → las sesiones del plan en un .ics. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams, meta = q.get("meta") ?? "", nivel = q.get("nivel") ?? "";
  const e = (await calendario()).find((x) => x.slug === q.get("c"));
  const plan = e && metasDe(e.categoria, e.detalle).includes(meta) && NIVELES.some(([n]) => n === nivel)
    ? crearPlan({ carrera: e.inicio, nombre: e.nombre, meta, nivel: nivel as Nivel, hoy: hoyISO() }) : null;
  if (!e || !plan) return new Response("No encontramos ese plan.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(planIcs(plan, e.slug, e.nombre), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="entrenar-${e.slug}.ics"`, "Cache-Control": "public, max-age=3600" } });
}
