import { sumarDias } from "./fechas";
import type { Evento } from "./eventos-types";

/** Avisos por correo de una competencia (ver migrations/007_calendario_avisos.sql). */
export interface Aviso { id: string; correo: string; slug: string; inicio: string; abierta: boolean; recordado: number; /** Cuándo se apuntó. */ creado?: string | Date }
export type Estado = Pick<Aviso, "inicio" | "abierta" | "recordado">;
export type Motivo = "inscripcion" | "fecha" | "reserva";

/** Días antes de la competencia en que conviene recordar la reserva. */
const RECORDATORIOS = [21, 60];
const SIN_RECORDAR = 999;
const tramo = (inicio: string, hoy: string) => RECORDATORIOS.find((d) => inicio <= sumarDias(hoy, d)) ?? SIN_RECORDAR;

export const esIdAviso = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

export function validarCorreo(x: unknown): string {
  const c = typeof x === "string" ? x.trim().toLowerCase() : "";
  if (c.length > 254 || !/^[^\s@<>"',;:\\()[\]]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(c)) throw new Error("Revisa tu correo.");
  return c;
}

/** El buzón al que llega de verdad: ana+1@ y ana@ son el mismo, y Gmail ignora los puntos. Solo sirve para contar. */
export function buzon(correo: string): string {
  const [local, dominio] = correo.split("@"), base = local.split("+")[0];
  return /^(gmail|googlemail)\.com$/.test(dominio) ? `${base.replace(/\./g, "")}@gmail.com` : `${base}@${dominio}`;
}

/** Lo que la persona ya está viendo al apuntarse: de eso no se le avisa. */
export const estadoInicial = (e: Evento, hoy: string): Estado => ({ inicio: e.inicio, abierta: Boolean(e.abierta), recordado: tramo(e.inicio, hoy) });

/** Qué hay de nuevo desde el último correo. Nada si la competencia ya empezó o salió del calendario. */
export function novedades(a: Estado, e: Evento | undefined, hoy: string): { motivos: Motivo[]; estado: Estado } | null {
  if (!e || e.inicio <= hoy) return null;
  const motivos: Motivo[] = [], t = tramo(e.inicio, hoy);
  if (e.abierta && !a.abierta) motivos.push("inscripcion");
  if (e.inicio !== a.inicio) motivos.push("fecha");
  if (t < a.recordado) motivos.push("reserva");
  // `abierta` no vuelve a falso: si la fuente titubea, no se avisa dos veces.
  return motivos.length ? { motivos, estado: { inicio: e.inicio, abierta: a.abierta || Boolean(e.abierta), recordado: Math.min(a.recordado, t) } } : null;
}

/**
 * A quien se apuntó antes se le prometió escribirle solo por tres motivos: no recibe el correo
 * del final, y su aviso se borra al empezar la carrera, como se le dijo.
 */
export const DESDE_FINAL = "2026-12-31T00:00:00Z";
/** Al día siguiente de terminar, y hasta una semana después por si la tarea no corrió. */
export function toca(a: Pick<Aviso, "creado">, e: Pick<Evento, "fin"> | undefined, hoy: string): boolean {
  return Boolean(e && a.creado && new Date(a.creado) >= new Date(DESDE_FINAL) && e.fin < hoy && e.fin >= sumarDias(hoy, -7));
}
