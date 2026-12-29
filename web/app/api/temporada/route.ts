import { recibir, responder } from "@/lib/alta";
import { correoTemporada, enviar } from "@/lib/avisos-correo";
import { pedirTemporada } from "@/lib/cuenta-store";
import { limpiar } from "@/lib/temporada";

const LUEGO = "No pudimos enviarte el enlace. Inténtalo en un rato.";
/** Manda el enlace por correo. Nunca lo devuelve aquí: la prueba de que el correo es tuyo es abrirlo. */
export async function POST(request: Request) {
  const r = await recibir(request, LUEGO, 8000);
  if (r instanceof Response) return r;
  try {
    const t = await pedirTemporada(r.correo, limpiar(r.cuerpo.slugs));
    if (t === "tope") return responder(429, "Hoy no podemos enviar más enlaces. Inténtalo mañana.");
    if (t !== "ya" && !(await enviar([correoTemporada(r.correo, t.id)]))) return responder(503, LUEGO);
  } catch (e) { console.warn("temporada:", e instanceof Error ? e.message : e); return responder(503, LUEGO); }
  return responder(200);
}
