import { estadoInicial, validarCorreo } from "@/lib/avisos";
import { correoActivado, enviar } from "@/lib/avisos-correo";
import { apuntar } from "@/lib/avisos-store";
import { AMBITO_CLICS } from "@/lib/clics";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO } from "@/lib/eventos";
import { visitaDeFicha } from "@/lib/ficha-visita";
import { dentroDelLimite } from "@/lib/limite";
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
  const hoy = hoyISO(), evento = (await calendario()).find((e) => e.slug === cuerpo.slug && e.inicio > hoy);
  if (!evento) return responder(400, "Esta competencia ya no está en el calendario.");
  try {
    const r = await apuntar(correo, evento.slug, estadoInicial(evento, hoy));
    if (r === "tope") return responder(429, "Hoy no podemos activar más avisos. Inténtalo mañana.");
    // El aviso ya quedó activo: si este correo no sale, no se pierde nada.
    if (r !== "ya") await enviar([correoActivado(correo, r.id, evento)]);
  } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
  // La misma respuesta siempre: no revela si ese correo ya estaba apuntado.
  return responder(200);
}
