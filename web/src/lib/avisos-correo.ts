import { createHash } from "node:crypto";
import { novedades, type Motivo } from "./avisos";
import { anotarBusquedas, anotarEnviados, anotarVistos, anotarVuelos, avisosConfirmados, borrarVuelosViejos, busquedasListas, limpiarAvisos, vuelosPorRevisar } from "./avisos-store";
import { nochesAntes, ventanaEstadia } from "./afiliados";
import { bajo, describir, MAX_EN_CORREO, motivo, nuevasPara, type Filtro } from "./busquedas";
import { SITE_URL } from "./config";
import { escapeHtml, REMITENTE } from "./correo";
import { calendario, hoyISO } from "./eventos";
import type { Evento } from "./eventos-types";
import { rangoFechas } from "./fechas";
import { ORIGENES } from "./origenes";
import { buscarVuelos, hayPrecios } from "./precios";

interface Correo { from: string; to: string[]; subject: string; html: string; text: string; headers?: Record<string, string> }
const enlace = (id: string) => `${SITE_URL}/avisos/${id}`;
const pagina = (e: Evento) => `${SITE_URL}/eventos/${e.categoria}/${e.slug}`;

function armar(correo: string, id: string, asunto: string, lineas: string[], boton: [string, string], pie: string, lista: { titulo: string; sub: string; url: string }[] = [], salir = "Dejar de recibir avisos"): Correo {
  const p = (t: string, s: string) => `<p style="margin:0 0 16px;${s}">${t}</p>`;
  return {
    from: REMITENTE, to: [correo], subject: asunto.slice(0, 150),
    html: `<div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#3b2116;max-width:520px;background:#f7f0e7;padding:28px;border-radius:20px">${lineas.map((l, i) => p(escapeHtml(l), i ? "" : "font-size:22px;font-weight:600")).join("")}${lista.map((x) => p(`<a href="${escapeHtml(x.url)}" style="color:#3b2116;font-weight:600">${escapeHtml(x.titulo)}</a><br><span style="font-size:14px;color:#6f5849">${escapeHtml(x.sub)}</span>`, "")).join("")}${p(`<a href="${escapeHtml(boton[1])}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#3b2116;color:#f6ede2;text-decoration:none;font-weight:600">${escapeHtml(boton[0])}</a>`, "")}<p style="margin:0;font-size:13px;color:#6f5849">${escapeHtml(pie)} <a href="${enlace(id)}" style="color:#6f5849">${escapeHtml(salir)}</a></p></div>`,
    text: `${[...lineas, ...lista.map((x) => `${x.titulo}\n${x.sub}\n${x.url}`)].join("\n\n")}\n\n${boton[0]}: ${boton[1]}\n\n${pie} ${salir}: ${enlace(id)}`,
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

const CAMBIAR = "Cambiar, pausar o salir";
export function correoBusqueda(correo: string, id: string, f: Filtro): Correo {
  return armar(correo, id, `Te avisaremos: ${describir(f)}`, ["Listo", `Te escribiremos cuando aparezcan competencias nuevas de ${describir(f)}.`, "Como máximo un correo cada dos semanas, y solo si hay algo nuevo."], ["Ver competencias", SITE_URL], "¿No lo pediste?", [], CAMBIAR);
}
export function correoNuevas(correo: string, id: string, nuevas: Evento[], vuelos: Map<string, { usd: number; ciudad: string }>): Correo {
  const hay = nuevas.length, vistas = nuevas.slice(0, MAX_EN_CORREO);
  const titulo = hay === 1 ? `Nueva: ${nuevas[0].nombre}` : `${hay} competencias nuevas para ti`;
  return armar(correo, id, titulo, [hay === 1 ? "Una competencia nueva para ti" : titulo, ...(hay > vistas.length ? [`Estas son las ${vistas.length} más próximas.`] : [])], ["Ver el calendario", SITE_URL], "Te escribimos porque sigues estas competencias.",
    vistas.map((e) => { const v = vuelos.get(e.slug); return { titulo: e.nombre, sub: `${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}. ${motivo(e)}${v ? `, vuelos desde US$ ${v.usd} desde ${v.ciudad}` : ""}.`, url: pagina(e) }; }), CAMBIAR);
}
export function correoVuelo(correo: string, id: string, e: Evento, ciudad: string, usd: number, antes?: number): Correo {
  const cuando = `${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}, ${e.pais}`, cola = "Por persona, ida y vuelta. Es un precio que vieron otros viajeros hace poco y puede cambiar.";
  return antes === undefined
    ? armar(correo, id, `Seguimos tu vuelo a ${e.nombre}`, ["Seguimos tu vuelo", `${e.nombre} · ${cuando}`, `Desde ${ciudad}, hoy desde US$ ${usd}. Te escribiremos si baja al menos 10 %.`], ["Ver vuelos", pagina(e)], "¿No lo pediste?")
    : armar(correo, id, `Bajó el vuelo a ${e.nombre}: US$ ${usd}`, [`Bajó de US$ ${antes} a US$ ${usd}`, `Desde ${ciudad} para ${e.nombre}, ${cuando}.`, cola], ["Ver vuelos", pagina(e)], "Te escribimos porque sigues este vuelo.");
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

/** Rutas que se consultan por vuelta: cada una son tres preguntas a Travelpayouts. */
const RUTAS = 6, POR_VUELTA = 30;
export async function precioLigero(e: Evento, origen: string): Promise<number | null> {
  const desde = ORIGENES.get(origen);
  if (!hayPrecios() || !desde || !e.aeropuerto || e.aeropuerto.codigo === origen) return null;
  const v = ventanaEstadia(e.inicio, e.fin, nochesAntes(e));
  try { return (await buscarVuelos(origen, e.aeropuerto.codigo, v.checkin, v.checkout, e, desde.pais, true)).vuelos[0]?.usd ?? null; } catch { return null; }
}

/** Competencias nuevas para quien sigue un deporte o un país. Sin nada nuevo, no sale ningún correo. */
export async function enviarNuevas(ahora = new Date()): Promise<number> {
  const eventos = await calendario(), hoy = hoyISO();
  const vistos = await anotarVistos(eventos.map((e) => e.slug)); // También de madrugada, para no perder el momento.
  if (!horaAmable(ahora) || !process.env.RESEND_API_KEY) return 0;
  const corte = new Date(Math.max(0, ...vistos.values()));
  const tanda = (await busquedasListas()).map((b) => ({ b, nuevas: nuevasPara(b.filtros, eventos, vistos, new Date(b.desde).getTime(), hoy) })).filter((t) => t.nuevas.length).slice(0, POR_VUELTA);
  if (!tanda.length) return 0;
  const rutas = new Map<string, Promise<number | null>>();
  const correos = await Promise.all(tanda.map(async ({ b, nuevas }) => {
    const vuelos = new Map<string, { usd: number; ciudad: string }>();
    for (const e of b.origen ? nuevas.slice(0, MAX_EN_CORREO) : []) {
      const k = e.slug + b.origen;
      if (!rutas.has(k) && rutas.size < RUTAS) rutas.set(k, precioLigero(e, b.origen));
      const usd = await rutas.get(k);
      if (usd) vuelos.set(e.slug, { usd, ciudad: ORIGENES.get(b.origen)!.ciudad });
    }
    return correoNuevas(b.correo, b.id, nuevas, vuelos);
  }));
  if (!(await enviar(correos))) return 0;
  await anotarBusquedas(tanda.map((t) => t.b.id), corte);
  return tanda.length;
}

/** Mira primero las rutas que llevan más tiempo sin revisarse. */
export async function enviarVuelosQueBajaron(ahora = new Date()): Promise<number> {
  if (!horaAmable(ahora) || !process.env.RESEND_API_KEY || !hayPrecios()) return 0;
  const hoy = hoyISO(), futuros = (await calendario()).filter((e) => e.inicio > hoy), porSlug = new Map(futuros.map((e) => [e.slug, e]));
  await borrarVuelosViejos(futuros.map((e) => e.slug));
  const seguidos = await vuelosPorRevisar(RUTAS), rutas = new Map<string, Promise<number | null>>();
  for (const v of seguidos) if (!rutas.has(v.slug + v.origen)) rutas.set(v.slug + v.origen, precioLigero(porSlug.get(v.slug)!, v.origen));
  const filas = await Promise.all(seguidos.map(async (v) => { const usd = await rutas.get(v.slug + v.origen)!; return { v, usd: new Date(v.proximo) <= ahora && bajo(v.usd, usd) ? usd : null }; }));
  const bajaron = filas.filter((f): f is { v: (typeof filas)[number]["v"]; usd: number } => f.usd !== null).slice(0, POR_VUELTA);
  const salio = !bajaron.length || await enviar(bajaron.map(({ v, usd }) => correoVuelo(v.correo, v.id, porSlug.get(v.slug)!, ORIGENES.get(v.origen)!.ciudad, usd, v.usd)));
  if (filas.length) await anotarVuelos(filas.map(({ v, usd }) => ({ id: v.id, usd: salio && bajaron.some((b) => b.v.id === v.id) ? usd : null })));
  return salio ? bajaron.length : 0;
}
