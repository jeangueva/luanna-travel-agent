import { esIdAviso } from "@/lib/avisos";
import { borrarNota, confirmarNota } from "@/lib/cuenta-store";

/** Publicar pide un toque en la página: los filtros de correo abren los enlaces solos. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esIdAviso(id)) return new Response(null, { status: 404 });
  const accion = new URLSearchParams((await request.text()).slice(0, 200)).get("accion");
  if (accion === "publicar") await confirmarNota(id);
  else if (accion === "borrar") await borrarNota(id);
  else return new Response(null, { status: 400 });
  return new Response(null, { status: 303, headers: { Location: `/notas/${id}`, "Cache-Control": "no-store" } });
}
