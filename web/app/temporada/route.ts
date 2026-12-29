/** Dirección anterior de Mis carreras. Sigue viva por los enlaces ya enviados: conserva `?c=`, y el navegador conserva `#k=`. */
export function GET(req: Request) {
  return new Response(null, { status: 308, headers: { Location: `/mis-carreras${new URL(req.url).search}` } });
}
