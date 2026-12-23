import { esIdAviso } from "@/lib/avisos";
import { revisarPropuesta } from "@/lib/propuestas-store";

/** Aprobar o rechazar pide un toque en la página: los filtros de correo abren los enlaces solos. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdAviso(id)) return new Response(null, { status: 404 });
  const accion = new URLSearchParams((await request.text()).slice(0, 200)).get("accion");
  const estado = accion === "aprobar" ? "aprobada" : accion === "rechazar" ? "rechazada" : accion === "deshacer" ? "pendiente" : null;
  if (!estado) return new Response(null, { status: 400 });
  await revisarPropuesta(id, estado);
  return new Response(null, { status: 303, headers: { Location: `/propuestas/${id}`, "Cache-Control": "no-store" } });
}
