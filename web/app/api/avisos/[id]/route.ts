import { esIdAviso } from "@/lib/avisos";
import { validarFiltro } from "@/lib/busquedas";
import { borrarAviso, pausarBusqueda, quitarFiltro } from "@/lib/avisos-store";

/**
 * Baja, salvo que pida otra cosa. El id es secreto y basta como permiso: así funciona también el botón
 * "Cancelar suscripción" de Gmail y Apple Mail.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdAviso(id)) return new Response(null, { status: 404 });
  const q = new URLSearchParams((await request.text()).slice(0, 2000)), accion = q.get("accion");
  if (accion === "pausar" || accion === "seguir") await pausarBusqueda(id, accion === "pausar");
  else if (accion === "quitar") {
    try { await quitarFiltro(id, validarFiltro(JSON.parse(q.get("filtro") ?? ""))); } catch { return new Response(null, { status: 400 }); }
  } else await borrarAviso(id);
  return new Response(null, { status: 303, headers: { Location: `/avisos/${id}`, "Cache-Control": "no-store" } });
}
