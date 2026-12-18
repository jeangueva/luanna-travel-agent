import { AMBITO_CLICS, validarClic } from "@/lib/clics";
import { registrarClic } from "@/lib/clics-store";
import { calendario } from "@/lib/eventos";
import { crearFicha, visitaDeFicha } from "@/lib/ficha-visita";
import { mismoOrigen } from "@/lib/portal-auth";

const sinCache = { "Cache-Control": "no-store" };

/** Entrega la ficha firmada de la visita. */
export function GET(request: Request) {
  const sitio = request.headers.get("sec-fetch-site");
  if (sitio && sitio !== "same-origin") return new Response(null, { status: 403, headers: sinCache });
  return Response.json({ ficha: crearFicha(AMBITO_CLICS) ?? "" }, { headers: sinCache });
}

/** Responde 204 aunque falle la base: medir nunca bloquea a nadie. */
export async function POST(request: Request) {
  if (!mismoOrigen(request)) return new Response(null, { status: 403 });
  const raw = await request.text();
  if (raw.length > 512) return new Response(null, { status: 413 });
  let clic;
  try { clic = validarClic(JSON.parse(raw)); } catch { return new Response(null, { status: 400 }); }
  const visita = visitaDeFicha(clic.ficha, AMBITO_CLICS);
  if (!visita) return new Response(null, { status: 403 });
  // Solo competencias que existen: nadie puede llenar la tabla con nombres inventados.
  if (clic.slug && !(await calendario()).some((e) => e.slug === clic.slug)) return new Response(null, { status: 400 });
  try { await registrarClic(visita, clic.accion, clic.slug); } catch { /* Sin base o sin tabla se pierde el dato y nada más. */ }
  return new Response(null, { status: 204, headers: sinCache });
}
