import { esIdAviso } from "@/lib/avisos";
import { borrarAviso } from "@/lib/avisos-store";

/**
 * Baja. El id es secreto y basta como permiso: así funciona también el botón
 * "Cancelar suscripción" de Gmail y Apple Mail.
 */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdAviso(id)) return new Response(null, { status: 404 });
  await borrarAviso(id);
  return new Response(null, { status: 303, headers: { Location: `/avisos/${id}`, "Cache-Control": "no-store" } });
}
