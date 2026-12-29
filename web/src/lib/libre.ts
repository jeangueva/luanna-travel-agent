import type { Evento } from "./eventos-types";
import { aFechaLocal, sumarDias } from "./fechas";

/** Los días que alguien tiene libres, ambos incluidos. */
export interface Libre { desde: string; hasta: string }
const FECHA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const libreValido = (l: Libre, hoy: string) => FECHA.test(l.desde) && FECHA.test(l.hasta) && l.hasta >= l.desde && l.hasta >= hoy;

/** La carrera entera entra en esos días. En las de más de tres se compite un solo día: basta con que uno caiga dentro. */
export function cabe(e: Pick<Evento, "inicio" | "fin">, { desde, hasta }: Libre): boolean {
  return e.fin > sumarDias(e.inicio, 2) ? e.inicio <= hasta && e.fin >= desde : e.inicio >= desde && e.fin <= hasta;
}
/** Para el aviso por correo, que se guarda por meses: [4, 5]. */
export function mesesDeLibre({ desde, hasta }: Libre): number[] {
  const m: number[] = [], fin = aFechaLocal(hasta);
  for (const d = new Date(Number(desde.slice(0, 4)), Number(desde.slice(5, 7)) - 1, 1); d <= fin && m.length < 12; d.setMonth(d.getMonth() + 1)) m.push(d.getMonth() + 1);
  return m.sort((a, b) => a - b);
}
