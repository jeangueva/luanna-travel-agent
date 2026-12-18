import { calendario, hoyISO } from "@/lib/eventos";
import { sumarDias } from "@/lib/fechas";
import { hayPrecios, precioVuelo } from "@/lib/precios";

const FECHA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** El destino sale de la competencia, no de quien pregunta: no sirve como buscador para terceros. */
export async function GET(request: Request) {
  const nada = (status: number) => Response.json({ precio: null }, { status, headers: { "Cache-Control": "no-store" } });
  const sitio = request.headers.get("sec-fetch-site");
  if (sitio && sitio !== "same-origin") return nada(403);
  if (!hayPrecios()) return nada(503);
  const q = new URL(request.url).searchParams;
  const origen = q.get("origen") ?? "", ida = q.get("ida") ?? "", vuelta = q.get("vuelta") ?? "";
  const e = (await calendario()).find((x) => x.slug === q.get("slug"));
  if (!e?.aeropuerto || !/^[A-Z]{3}$/.test(origen) || origen === e.aeropuerto.codigo || !FECHA.test(ida) || !FECHA.test(vuelta)
    || ida < hoyISO() || vuelta <= ida || ida < sumarDias(e.inicio, -30) || vuelta > sumarDias(e.fin, 30)) return nada(400);
  try {
    return Response.json({ precio: await precioVuelo(origen, e.aeropuerto.codigo, ida, vuelta) }, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch (err) { console.warn("precio:", err instanceof Error ? err.message : err); return nada(502); }
}
