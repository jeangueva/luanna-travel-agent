import { validarCorreo } from "./avisos";
import { AMBITO_CLICS } from "./clics";
import { correoConfigurado } from "./correo";
import { visitaDeFicha } from "./ficha-visita";
import { dentroDelLimite } from "./limite";
import { mismoOrigen } from "./portal-auth";

export const responder = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store" } });

/** Lo que se comprueba antes de aceptar un formulario que manda un correo. */
export async function recibir(request: Request, luego: string, tope = 1024): Promise<Response | { correo: string; cuerpo: Record<string, unknown> }> {
  if (!mismoOrigen(request)) return responder(403, luego);
  if (!correoConfigurado()) return responder(503, luego);
  const raw = await request.text();
  if (raw.length > tope) return responder(413, luego);
  let cuerpo: Record<string, unknown>, correo: string;
  try { cuerpo = Object(JSON.parse(raw)); } catch { return responder(400, luego); }
  if (!visitaDeFicha(cuerpo.ficha, AMBITO_CLICS)) return responder(403, "Recarga la página e inténtalo otra vez.");
  try { correo = validarCorreo(cuerpo.correo); } catch (e) { return responder(400, (e as Error).message); }
  if (!(await dentroDelLimite(request, "LIMITE_AVISOS"))) return responder(429, "Espera un minuto e inténtalo otra vez.");
  return { correo, cuerpo };
}
