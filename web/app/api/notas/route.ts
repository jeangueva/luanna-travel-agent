import { recibir, responder } from "@/lib/alta";
import { correoNota, enviar } from "@/lib/avisos-correo";
import { guardarNota } from "@/lib/cuenta-store";
import { calendario } from "@/lib/eventos";
import { serieDe, validarEstrellas } from "@/lib/notas";

const LUEGO = "No pudimos guardar tu calificación. Inténtalo en un rato.";
export async function POST(request: Request) {
  const r = await recibir(request, LUEGO);
  if (r instanceof Response) return r;
  const evento = (await calendario()).find((e) => e.slug === r.cuerpo.slug);
  if (!evento) return responder(400, "Esta competencia ya no está en el calendario.");
  let estrellas;
  try { estrellas = validarEstrellas(r.cuerpo); } catch (e) { return responder(400, (e as Error).message); }
  try {
    const n = await guardarNota(r.correo, serieDe(evento.slug), evento.slug, estrellas);
    if (n === "tope" || n === "ya") return responder(429, "Hoy no podemos recibir más calificaciones. Inténtalo mañana.");
    // Sin el correo no se puede confirmar: mejor decirlo.
    if (!(await enviar([correoNota(r.correo, n.id, evento)]))) return responder(503, LUEGO);
  } catch (e) { console.warn("notas:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
  return responder(200);
}
