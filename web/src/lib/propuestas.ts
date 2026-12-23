import { esCategoria, textoSano, type Categoria } from "./eventos-types";
import { validarCorreo } from "./avisos";

export interface Propuesta { nombre: string; categoria: Categoria; inicio: string; fin: string; ciudad: string; iso: string; url: string; detalle: string; correo: string }
const FECHA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const regiones = new Intl.DisplayNames("es", { type: "region", fallback: "none" });
/** Códigos que el navegador nombra pero no son un país: región desconocida, Unión Europea, Naciones Unidas… */
export const esPais = (iso: string) => { const n = /^[A-Z]{2}$/.test(iso) ? regiones.of(iso) : undefined; return Boolean(n && n !== iso && !/desconocid|europea|eurozona|naciones|mundo|pseudo|remot/i.test(n)); };
export const nombrePais = (iso: string) => (iso === "HK" ? "Hong Kong" : regiones.of(iso) ?? iso);

/** La web del organizador: https, sin usuario ni puerto. */
export function webValida(x: unknown): string | null {
  try {
    const u = new URL(String(x).trim());
    return u.protocol === "https:" && !u.username && !u.password && !u.port && u.hostname.includes(".") && u.href.length <= 300 ? u.href : null;
  } catch { return null; }
}

/** Lo que llega del formulario, ya limpio. Lanza un error con el mensaje para la persona. */
export function validarPropuesta(x: Record<string, unknown>, hoy: string): Propuesta {
  const t = (k: string) => (typeof x[k] === "string" ? (x[k] as string).trim().replace(/\s+/g, " ") : "");
  const nombre = t("nombre"), ciudad = t("ciudad"), categoria = t("categoria"), iso = t("iso").toUpperCase(), inicio = t("inicio"), fin = t("fin") || inicio, detalle = t("detalle");
  if (!textoSano(nombre)) throw new Error("Escribe el nombre de la competencia, sin enlaces.");
  if (!esCategoria(categoria)) throw new Error("Elige el deporte.");
  if (!FECHA.test(inicio) || inicio < hoy) throw new Error("La fecha tiene que ser de hoy en adelante.");
  if (!FECHA.test(fin) || fin < inicio || Date.parse(fin) - Date.parse(inicio) > 14 * 864e5) throw new Error("Revisa la fecha de cierre.");
  if (!textoSano(ciudad)) throw new Error("Escribe la ciudad.");
  if (!esPais(iso)) throw new Error("Elige el país.");
  if (detalle && (!textoSano(detalle) || detalle.length > 120)) throw new Error("Las distancias van en una línea corta, sin enlaces.");
  const url = webValida(x.url);
  if (!url) throw new Error("La web oficial tiene que empezar con https://");
  return { nombre, categoria, inicio, fin, ciudad, iso, url, detalle, correo: validarCorreo(x.correo) };
}
