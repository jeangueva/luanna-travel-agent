import { SITE_URL } from "./config";
import { textoSano } from "./eventos-types";
import { limpiar } from "./temporada";

export const MAX_NOMBRE = 40;
/** El nombre viaja en el enlace: solo texto corriente, sin direcciones web. */
export function nombreClub(x: unknown): string {
  const t = typeof x === "string" ? x.replace(/\s+/g, " ").trim() : "";
  return t.length <= MAX_NOMBRE && textoSano(t) && !/\.[a-z]{2,}/i.test(t) ? t : "";
}
export const enlaceClub = (slugs: string[], nombre = "") => { const n = nombreClub(nombre); return `${SITE_URL}/club?${n ? `n=${encodeURIComponent(n)}&` : ""}c=${limpiar(slugs).join(",")}`; };
export function leerClub(busqueda: string): { nombre: string; slugs: string[] } {
  const q = new URLSearchParams(busqueda);
  return { nombre: nombreClub(q.get("n")), slugs: limpiar((q.get("c") ?? "").split(",")) };
}
