/** Límites por conexión de Cloudflare (ver "ratelimits" en wrangler.jsonc). La IP no se guarda. */
type Limitador = { limit(o: { key: string }): Promise<{ success: boolean }> };

export async function dentroDelLimite(request: Request, nombre: "LIMITE_AVISOS" | "LIMITE_PRECIO"): Promise<boolean> {
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) return true; // Solo pasa fuera de Cloudflare: pruebas y desarrollo.
  // Una casa con IPv6 tiene millones de direcciones: se cuenta la red /64.
  const key = ip.includes(":") ? red64(ip) : ip;
  try {
    const { env } = await import("cloudflare:workers");
    const limitador = (env as Record<string, unknown>)[nombre] as Limitador | undefined;
    if (!limitador) { console.warn("límite sin configurar:", nombre); return true; }
    return (await limitador.limit({ key })).success;
  } catch (e) { console.warn("límite:", e instanceof Error ? e.message : e); return true; }
}

export function red64(ip: string): string {
  const [a, b] = ip.toLowerCase().split("::"), izq = a ? a.split(":") : [], der = b ? b.split(":") : [];
  const grupos = b === undefined ? izq : [...izq, ...Array(Math.max(0, 8 - izq.length - der.length)).fill("0"), ...der];
  return grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}
