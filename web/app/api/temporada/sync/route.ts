import { sincronizar } from "@/lib/cuenta-store";
import { dentroDelLimite } from "@/lib/limite";
import { mismoOrigen } from "@/lib/portal-auth";
import { esLlave, limpiar } from "@/lib/temporada";

const responder = (status: number, x: object = {}) => Response.json(x, { status, headers: { "Cache-Control": "no-store" } });
/** Suma, quita y devuelve la lista. La llave del enlace es el permiso. */
export async function POST(request: Request) {
  if (!mismoOrigen(request)) return responder(403);
  const raw = await request.text();
  if (raw.length > 20_000) return responder(413);
  let c: Record<string, unknown>;
  try { c = Object(JSON.parse(raw)); } catch { return responder(400); }
  if (!esLlave(c.llave)) return responder(400);
  if (!(await dentroDelLimite(request, "LIMITE_PRECIO"))) return responder(429);
  try {
    const slugs = await sincronizar(c.llave, limpiar(c.mas), limpiar(c.menos));
    return slugs ? responder(200, { slugs }) : responder(404);
  } catch (e) { console.warn("temporada:", e instanceof Error ? e.message : e); return responder(503); }
}
