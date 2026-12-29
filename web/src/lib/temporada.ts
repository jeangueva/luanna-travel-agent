import { diasFaltantes } from "./fechas";

/**
 * Las carreras guardadas viven en el navegador: no hace falta cuenta. Quien quiere verlas en otro
 * equipo pide un enlace por correo; ese enlace deja aquí una llave y desde entonces los cambios se mandan al servidor.
 */
const CLAVE = "luanna-temporada", LLAVE = "luanna-temporada-llave", PENDIENTE = "luanna-temporada-cambios";
export const MAX_TEMPORADA = 40;
const vale = (s: unknown): s is string => typeof s === "string" && /^[a-z0-9-]{1,140}$/.test(s);
export const limpiar = (x: unknown): string[] => [...new Set((Array.isArray(x) ? x : []).filter(vale))].slice(-MAX_TEMPORADA); // Las más nuevas: las ya corridas siguen en la lista.
export const esLlave = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);

export function leerTemporada(): string[] {
  try { return limpiar(JSON.parse(localStorage.getItem(CLAVE) ?? "[]")); } catch { return []; }
}
/** Lo que falta mandar: true = se sumó, false = se quitó. Sobrevive a quedarse sin internet. */
function leerCambios(): Record<string, boolean> {
  try { return Object.fromEntries(Object.entries(Object(JSON.parse(localStorage.getItem(PENDIENTE) ?? "{}"))).filter((e): e is [string, boolean] => vale(e[0]) && typeof e[1] === "boolean")); } catch { return {}; }
}
export function llave(): string | null {
  try { const k = localStorage.getItem(LLAVE); return esLlave(k) ? k : null; } catch { return null; }
}
/** Devuelve false si el navegador no deja guardar. */
export function guardarTemporada(slugs: string[]): boolean {
  const antes = leerTemporada(), ahora = limpiar(slugs);
  try { localStorage.setItem(CLAVE, JSON.stringify(ahora)); } catch { return false; }
  if (llave()) {
    const c = leerCambios();
    for (const s of ahora) if (!antes.includes(s)) c[s] = true;
    for (const s of antes) if (!ahora.includes(s)) c[s] = false;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(c)); } catch { /* Se mandará lo que se pueda. */ }
    void sincronizarTemporada();
  }
  return true;
}
/** Al abrir el enlace: lo de este equipo se suma a lo que ya había. */
export function vincular(k: string): boolean {
  try {
    localStorage.setItem(PENDIENTE, JSON.stringify(Object.fromEntries(leerTemporada().map((s) => [s, true]))));
    localStorage.setItem(LLAVE, k);
    return true;
  } catch { return false; }
}
export function desvincular(): void { try { localStorage.removeItem(LLAVE); localStorage.removeItem(PENDIENTE); } catch { /* Nada que quitar. */ } }

let enCurso: Promise<string[] | null> = Promise.resolve(null);
/** Manda los cambios y trae la lista. null si no hay llave o no se pudo; lo pendiente se intenta la próxima vez. */
export function sincronizarTemporada(): Promise<string[] | null> {
  return (enCurso = enCurso.then(async () => {
    const k = llave();
    if (!k) return null;
    const c = leerCambios(), de = (v: boolean) => Object.keys(c).filter((s) => c[s] === v);
    try {
      const r = await fetch("/api/temporada/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ llave: k, mas: de(true).slice(0, MAX_TEMPORADA), menos: de(false).slice(0, 80) }), keepalive: true });
      if (r.status === 404) { desvincular(); return null; } // La borraron desde el correo.
      if (!r.ok) return null;
      const del = limpiar((await r.json()).slugs);
      // Lo que cambió mientras tanto queda pendiente y manda sobre la respuesta.
      const nuevos = leerCambios(), quedan = Object.fromEntries(Object.entries(nuevos).filter(([s, v]) => c[s] !== v));
      const lista = limpiar([...del.filter((s) => quedan[s] !== false), ...Object.keys(quedan).filter((s) => quedan[s])]);
      localStorage.setItem(PENDIENTE, JSON.stringify(quedan)); localStorage.setItem(CLAVE, JSON.stringify(lista));
      return lista;
    } catch { return null; }
  }));
}

export function falta(inicio: string, desde = new Date()): string {
  const d = diasFaltantes(inicio, desde);
  return d < 0 ? "En curso" : d === 0 ? "Es hoy" : d === 1 ? "Es mañana" : `Faltan ${d} días`;
}
