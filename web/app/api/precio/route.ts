import aeropuertos from "../../../public/aeropuertos.json";
import { AMBITO_CLICS } from "@/lib/clics";
import { calendario, hoyISO } from "@/lib/eventos";
import { sumarDias } from "@/lib/fechas";
import { visitaDeFicha } from "@/lib/ficha-visita";
import { dentroDelLimite } from "@/lib/limite";
import { buscarVuelos, hayPrecios } from "@/lib/precios";

const FECHA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const paises = new Intl.DisplayNames("es", { type: "region", fallback: "none" }), LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const ISO = new Map(LETRAS.flatMap((a) => LETRAS.map((b) => [paises.of(a + b), a + b] as const)).reverse());
/** "Lima, Perú (LIM)" → LIM: PE */
const ORIGENES = new Map(aeropuertos.map((a) => [a.slice(-4, -1), ISO.get(a.slice(0, -6).split(", ").pop())]));

/** El destino sale de la competencia, no de quien pregunta: no sirve como buscador para terceros. */
export async function GET(request: Request) {
  const nada = (status: number) => Response.json({ desde: null, vuelos: [] }, { status, headers: { "Cache-Control": "no-store" } });
  const sitio = request.headers.get("sec-fetch-site");
  if (sitio && sitio !== "same-origin") return nada(403);
  if (!hayPrecios()) return nada(503);
  if (!visitaDeFicha(request.headers.get("x-ficha"), AMBITO_CLICS)) return nada(403);
  const q = new URL(request.url).searchParams;
  const origen = q.get("origen") ?? "", ida = q.get("ida") ?? "", vuelta = q.get("vuelta") ?? "";
  const e = (await calendario()).find((x) => x.slug === q.get("slug"));
  if (!e?.aeropuerto || !ORIGENES.has(origen) || origen === e.aeropuerto.codigo || !FECHA.test(ida) || !FECHA.test(vuelta)
    || ida < hoyISO() || vuelta <= ida || ida < sumarDias(e.inicio, -30) || vuelta > sumarDias(e.fin, 30)) return nada(400);
  if (!(await dentroDelLimite(request, "LIMITE_PRECIO"))) return nada(429);
  try {
    return Response.json(await buscarVuelos(origen, e.aeropuerto.codigo, ida, vuelta, e, ORIGENES.get(origen)), { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (err) { console.warn("precio:", err instanceof Error ? err.message : err); return nada(502); }
}
