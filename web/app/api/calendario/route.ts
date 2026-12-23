import { calendario } from "@/lib/eventos";
import { calendarioIcs } from "@/lib/ics";

const SLUG = /^[a-z0-9-]{1,120}$/;
/** ?c=slug,slug. Para una competencia o para suscribirse a Mi temporada: se actualiza si cambia una fecha. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const pedidos = [...new Set((q.get("c") ?? "").split(",").filter((s) => SLUG.test(s)))].slice(0, 60);
  const todos = await calendario(), lista = todos.filter((e) => pedidos.includes(e.slug));
  if (!lista.length) return new Response("No encontramos esas competencias.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const nombre = lista.length === 1 && q.get("tipo") !== "temporada" ? lista[0].nombre : "Mi temporada · Luanna";
  return new Response(calendarioIcs(lista, nombre), { headers: {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": `inline; filename="${lista.length === 1 ? lista[0].slug : "mi-temporada"}.ics"`,
    "Cache-Control": "public, max-age=3600",
  } });
}
