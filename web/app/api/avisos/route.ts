import { estadoInicial, validarCorreo } from "@/lib/avisos";
import { correoActivado, correoBusqueda, correoMensualActivado, correoVuelo, enviar, precioLigero } from "@/lib/avisos-correo";
import { apuntar, apuntarBusqueda, apuntarVuelo } from "@/lib/avisos-store";
import { validarFiltro } from "@/lib/busquedas";
import { AMBITO_CLICS } from "@/lib/clics";
import { correoConfigurado } from "@/lib/correo";
import { apuntarMensual } from "@/lib/cuenta-store";
import { esPais } from "@/lib/propuestas";
import { calendario, hoyISO } from "@/lib/eventos";
import { visitaDeFicha } from "@/lib/ficha-visita";
import { dentroDelLimite } from "@/lib/limite";
import { ORIGENES } from "@/lib/origenes";
import { mismoOrigen } from "@/lib/portal-auth";

const responder = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store" } });
const LUEGO = "No pudimos guardar tu aviso. Inténtalo en un rato.";

export async function POST(request: Request) {
  if (!mismoOrigen(request)) return responder(403, LUEGO);
  if (!correoConfigurado()) return responder(503, LUEGO);
  const raw = await request.text();
  if (raw.length > 1024) return responder(413, LUEGO);
  let cuerpo: Record<string, unknown>, correo: string;
  try { cuerpo = Object(JSON.parse(raw)); } catch { return responder(400, LUEGO); }
  if (!visitaDeFicha(cuerpo.ficha, AMBITO_CLICS)) return responder(403, "Recarga la página e inténtalo otra vez.");
  try { correo = validarCorreo(cuerpo.correo); } catch (e) { return responder(400, (e as Error).message); }
  if (!(await dentroDelLimite(request, "LIMITE_AVISOS"))) return responder(429, "Espera un minuto e inténtalo otra vez.");
  const TOPE = "Hoy no podemos activar más avisos. Inténtalo mañana.", origen = typeof cuerpo.origen === "string" && ORIGENES.has(cuerpo.origen) ? cuerpo.origen : "";
  if (cuerpo.mensual) {
    const iso = String(cuerpo.mensual);
    if (!/^[A-Z]{2}$/.test(iso) || !esPais(iso)) return responder(400, "Elige un país.");
    try {
      const r = await apuntarMensual(correo, iso, hoyISO().slice(0, 7));
      if (r === "tope") return responder(429, TOPE);
      if (r !== "ya") await enviar([correoMensualActivado(correo, r.id, iso)]);
    } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
    return responder(200);
  }
  if (cuerpo.filtro) {
    let filtro;
    try { filtro = validarFiltro(cuerpo.filtro); } catch (e) { return responder(400, (e as Error).message); }
    try {
      const r = await apuntarBusqueda(correo, filtro, origen);
      if (r === "tope") return responder(429, TOPE);
      if (r !== "ya") await enviar([correoBusqueda(correo, r.id, filtro)]);
    } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
    return responder(200);
  }
  const hoy = hoyISO(), evento = (await calendario()).find((e) => e.slug === cuerpo.slug && e.inicio > hoy);
  if (!evento) return responder(400, "Esta competencia ya no está en el calendario.");
  if (cuerpo.vuelo) {
    // El precio de partida lo pone el servidor, con la misma consulta que luego lo vigila.
    const usd = origen ? await precioLigero(evento, origen) : null;
    if (!usd) return responder(400, "Ahora no tenemos precios para esta ruta.");
    try {
      const r = await apuntarVuelo(correo, evento.slug, origen, usd);
      if (r === "tope") return responder(429, TOPE);
      if (r !== "ya") await enviar([correoVuelo(correo, r.id, evento, ORIGENES.get(origen)!.ciudad, usd)]);
    } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
    return responder(200);
  }
  try {
    const r = await apuntar(correo, evento.slug, estadoInicial(evento, hoy));
    if (r === "tope") return responder(429, TOPE);
    // El aviso ya quedó activo: si este correo no sale, no se pierde nada.
    if (r !== "ya") await enviar([correoActivado(correo, r.id, evento)]);
  } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
  // La misma respuesta siempre: no revela si ese correo ya estaba apuntado.
  return responder(200);
}
