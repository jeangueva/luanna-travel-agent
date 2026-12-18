import { esIdAviso } from "@/lib/avisos";
import { borrarAviso, confirmarAviso } from "@/lib/avisos-store";

/**
 * El id es secreto y basta como permiso. Sin `accion=confirmar` es una baja: así
 * funciona también el botón "Cancelar suscripción" de Gmail y Apple Mail.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdAviso(id)) return new Response(null, { status: 404 });
  const accion = new URLSearchParams((await request.text()).slice(0, 500)).get("accion");
  if (accion === "confirmar") await confirmarAviso(id); else await borrarAviso(id);
  return new Response(null, { status: 303, headers: { Location: `/avisos/${id}`, "Cache-Control": "no-store" } });
}
