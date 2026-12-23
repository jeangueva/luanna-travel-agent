import { enviar } from "@/lib/avisos-correo";
import { AMBITO_CLICS } from "@/lib/clics";
import { SITE_URL } from "@/lib/config";
import { correoConfigurado, escapeHtml, REMITENTE } from "@/lib/correo";
import { hoyISO } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { visitaDeFicha } from "@/lib/ficha-visita";
import { dentroDelLimite } from "@/lib/limite";
import { mismoOrigen } from "@/lib/portal-auth";
import { nombrePais, validarPropuesta, type Propuesta } from "@/lib/propuestas";
import { aprobadas, guardarPropuesta } from "@/lib/propuestas-store";

const EQUIPO = "team@luanna.app";
const responder = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store" } });
const LUEGO = "No pudimos enviarla. Inténtalo en un rato.";

function aviso(p: Propuesta, id: string) {
  const revisar = `${SITE_URL}/propuestas/${id}`;
  const filas: [string, string][] = [["Competencia", p.nombre], ["Deporte", ETIQUETA_CATEGORIA[p.categoria]], ["Fecha", rangoFechas(p.inicio, p.fin)], ["Lugar", `${p.ciudad}, ${nombrePais(p.iso)}`], ["Web", p.url], ["Distancias", p.detalle || "—"], ["La manda", p.correo]];
  return {
    from: REMITENTE, to: [EQUIPO], subject: `Nueva competencia para revisar: ${p.nombre}`.slice(0, 150),
    html: `<div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#3b2116;max-width:520px;background:#f7f0e7;padding:28px;border-radius:20px"><p style="margin:0 0 16px;font-size:22px;font-weight:600">Nueva competencia para revisar</p>${filas.map(([k, v]) => `<p style="margin:0 0 8px"><span style="color:#6f5849">${k}:</span> ${escapeHtml(v)}</p>`).join("")}<p style="margin:20px 0 0"><a href="${revisar}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#3b2116;color:#f6ede2;text-decoration:none;font-weight:600">Revisar y aprobar</a></p><p style="margin:16px 0 0;font-size:13px;color:#6f5849">Comprueba la fecha en la web oficial antes de aprobar. No reenvíes este correo: el botón aprueba sin pedir contraseña. Para escribirle a quien la mandó, usa un correo nuevo: <a href="mailto:${escapeHtml(p.correo)}" style="color:#6f5849">${escapeHtml(p.correo)}</a>.</p></div>`,
    text: `Nueva competencia para revisar\n\n${filas.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nRevisar y aprobar: ${revisar}\n\nComprueba la fecha en la web oficial antes de aprobar. No reenvíes este correo: el enlace aprueba sin pedir contraseña.`,
  };
}

export async function POST(request: Request) {
  if (!mismoOrigen(request)) return responder(403, LUEGO);
  if (!correoConfigurado()) return responder(503, LUEGO);
  const raw = await request.text();
  if (raw.length > 4096) return responder(413, LUEGO);
  let cuerpo: Record<string, unknown>;
  try { cuerpo = Object(JSON.parse(raw)); } catch { return responder(400, LUEGO); }
  if (!visitaDeFicha(cuerpo.ficha, AMBITO_CLICS)) return responder(403, "Recarga la página e inténtalo otra vez.");
  // Campo escondido: una persona no lo ve, un robot lo llena. Se responde igual para no darle pistas.
  if (typeof cuerpo.sitio === "string" && cuerpo.sitio) return responder(200);
  let p: Propuesta;
  try { p = validarPropuesta(cuerpo, hoyISO()); } catch (e) { return responder(400, (e as Error).message); }
  if (!(await dentroDelLimite(request, "LIMITE_AVISOS"))) return responder(429, "Espera un minuto e inténtalo otra vez.");
  try {
    const id = await guardarPropuesta(p);
    if (!id) return responder(429, "Hoy ya recibimos muchas. Inténtalo mañana.");
    await enviar([aviso(p, id)]); // Si el correo no sale, la propuesta igual queda guardada.
    return responder(200);
  } catch (e) { console.warn("propuestas:", e instanceof Error ? e.message : e); return responder(500, LUEGO); }
}

/** Lo lee el importador del calendario. Solo las aprobadas y sin el correo de nadie. */
export async function GET() {
  try { return Response.json(await aprobadas(hoyISO()), { headers: { "Cache-Control": "public, max-age=600" } }); }
  catch { return Response.json([], { status: 503 }); }
}
