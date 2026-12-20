import { createHash } from "node:crypto";
import { novedades, type Motivo } from "./avisos";
import { anotarEnviados, avisosConfirmados, limpiarAvisos } from "./avisos-store";
import { SITE_URL } from "./config";
import { escapeHtml, REMITENTE } from "./correo";
import { calendario, hoyISO } from "./eventos";
import type { Evento } from "./eventos-types";
import { rangoFechas } from "./fechas";

interface Correo { from: string; to: string[]; subject: string; html: string; text: string; headers?: Record<string, string> }
const enlace = (id: string) => `${SITE_URL}/avisos/${id}`;
const pagina = (e: Evento) => `${SITE_URL}/eventos/${e.categoria}/${e.slug}`;

function armar(correo: string, id: string, asunto: string, lineas: string[], boton: [string, string], pie: string): Correo {
  const p = (t: string, s: string) => `<p style="margin:0 0 16px;${s}">${t}</p>`;
  return {
    from: REMITENTE, to: [correo], subject: asunto.slice(0, 150),
    html: `<div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#3b2116;max-width:520px;background:#f7f0e7;padding:28px;border-radius:20px">${lineas.map((l, i) => p(escapeHtml(l), i ? "" : "font-size:22px;font-weight:600")).join("")}${p(`<a href="${escapeHtml(boton[1])}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#3b2116;color:#f6ede2;text-decoration:none;font-weight:600">${escapeHtml(boton[0])}</a>`, "")}<p style="margin:0;font-size:13px;color:#6f5849">${escapeHtml(pie)} <a href="${enlace(id)}" style="color:#6f5849">Dejar de recibir avisos</a></p></div>`,
    text: `${lineas.join("\n\n")}\n\n${boton[0]}: ${boton[1]}\n\n${pie} Dejar de recibir avisos: ${enlace(id)}`,
    headers: { "List-Unsubscribe": `<${SITE_URL}/api/avisos/${id}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

/** Se envía una vez, al activar. Si fue otra persona quien puso este correo, aquí mismo puede darse de baja. */
export function correoActivado(correo: string, id: string, e: Evento): Correo {
  return armar(correo, id, `Avisos activados: ${e.nombre}`, ["Avisos activados", `${e.nombre} · ${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}, ${e.pais}`, `Te escribiremos solo ${e.abierta ? "" : "cuando abra la inscripción, "}si cambia la fecha y cuando convenga reservar.`], ["Ver hoteles y vuelos", pagina(e)], "¿No pediste estos avisos?");
}

export function correoNovedad(correo: string, id: string, e: Evento, motivos: Motivo[]): Correo {
  const cuando = rangoFechas(e.inicio, e.fin);
  const frase: Record<Motivo, string> = {
    inscripcion: "Ya abrió la inscripción.",
    fecha: `Cambió la fecha: ahora es ${cuando}. Si ya reservaste, revisa tu viaje.`,
    reserva: "Se acerca la fecha. Es buen momento para reservar hotel y vuelo, antes de que se llenen los más cercanos.",
  };
  const asunto: Record<Motivo, string> = { fecha: `Cambió la fecha de ${e.nombre}`, inscripcion: `Ya puedes inscribirte en ${e.nombre}`, reserva: `Se acerca ${e.nombre}: reserva tu viaje` };
  const principal = (["fecha", "inscripcion", "reserva"] as const).find((m) => motivos.includes(m))!;
  return armar(correo, id, asunto[principal], [e.nombre, `${cuando} · ${e.ciudad}, ${e.pais}`, ...motivos.map((m) => frase[m])], ["Ver la competencia", pagina(e)], "Te escribimos porque pediste avisos de esta competencia.");
}

/** Hasta 100 correos en una sola llamada. La clave evita repetirlos si se reintenta. */
export async function enviar(correos: Correo[]): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !correos.length) return false;
  const body = JSON.stringify(correos);
  try {
    const r = await fetch("https://api.resend.com/emails/batch", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": createHash("sha256").update(body).digest("hex") }, body, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) console.warn("avisos: el correo respondió", r.status);
    return r.ok;
  } catch (e) { console.warn("avisos:", e instanceof Error ? e.message : e); return false; }
}

/** De 7 a. m. a 7 p. m. en Lima: nadie quiere un correo de madrugada. */
const horaAmable = (ahora: Date) => ahora.getUTCHours() >= 12;

/** Lo corre la tarea programada cada 6 horas. */
export async function enviarNovedades(ahora = new Date()): Promise<number> {
  if (!horaAmable(ahora) || !process.env.RESEND_API_KEY) return 0;
  const hoy = hoyISO();
  const porSlug = new Map((await calendario()).map((e) => [e.slug, e]));
  const tanda = (await avisosConfirmados()).flatMap((a) => {
    const e = porSlug.get(a.slug), n = novedades(a, e, hoy);
    return n ? [{ correo: correoNovedad(a.correo, a.id, e!, n.motivos), fila: { id: a.id, ...n.estado } }] : [];
  }).slice(0, 100);
  if (tanda.length) {
    if (!(await enviar(tanda.map((t) => t.correo)))) return 0;
    await anotarEnviados(tanda.map((t) => t.fila));
  }
  await limpiarAvisos(hoy);
  return tanda.length;
}
