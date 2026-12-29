/** Medición del calendario (ver migrations/006_calendario_clics.sql). */
export const AMBITO_CLICS = "calendario";
export const ACCIONES = ["portada", "ver", "mapa", "hoteles", "vuelos", "web", "avisame", "compartir", "calendario", "cuenta", "medalla", "anio", "preparar", "tienda", "socio", "destacada"] as const;
export type Accion = (typeof ACCIONES)[number];
export interface Clic { accion: Accion; slug: string; ficha: string }

export function validarClic(input: unknown): Clic {
  const c = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (!ACCIONES.includes(c.accion as Accion)) throw new Error("Acción inválida.");
  if (typeof c.slug !== "string" || !/^[a-z0-9-]{0,140}$/.test(c.slug) || (c.accion === "portada") !== (c.slug === "")) throw new Error("Competencia inválida.");
  if (typeof c.ficha !== "string" || c.ficha.length > 120) throw new Error("Falta la ficha de la visita.");
  return { accion: c.accion as Accion, slug: c.slug, ficha: c.ficha };
}

const GUARDADA = "luanna-visita";
let pedida: Promise<string> | null = null;
/**
 * Las páginas están en caché, así que la ficha firmada se pide aparte. Dura lo
 * que la pestaña: al pasar de la portada a una competencia sigue siendo la misma visita.
 */
export function ficha(): Promise<string> {
  return (pedida ??= (async () => {
    try {
      const f = sessionStorage.getItem(GUARDADA);
      if (f && Number(f.split(".")[0]) > Date.now() / 1000 + 60) return f;
    } catch { /* Sin almacenamiento se pide una nueva. */ }
    const r = await fetch("/api/clics", { cache: "no-store" });
    const f = r.ok ? String((await r.json()).ficha ?? "") : "";
    try { if (f) sessionStorage.setItem(GUARDADA, f); } catch { /* Opcional. */ }
    return f;
  })().catch(() => ""));
}

/** No bloquea nada ni falla hacia fuera. */
export function contar(accion: Accion, slug = "") {
  void ficha().then((f) => {
    if (!f) return;
    const cuerpo = JSON.stringify({ accion, slug, ficha: f } satisfies Clic);
    if (!navigator.sendBeacon?.("/api/clics", new Blob([cuerpo], { type: "application/json" }))) void fetch("/api/clics", { method: "POST", body: cuerpo, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  });
}
