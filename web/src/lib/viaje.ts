import { ALTA, CON_BICI, nochesAntes, ventanaEstadia } from "./afiliados";
import type { Evento } from "./eventos-types";
import { sumarDias } from "./fechas";

export interface Fechas { llegada: string; regreso: string }
const FECHA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** Que tengan sentido para esa carrera: alrededor de ella y con al menos una noche. */
export const fechasValen = (e: Pick<Evento, "inicio" | "fin">, f: Partial<Fechas>, hoy: string): f is Fechas =>
  FECHA.test(f.llegada ?? "") && FECHA.test(f.regreso ?? "") && f.llegada! >= hoy && f.regreso! > f.llegada! && f.llegada! >= sumarDias(e.inicio, -60) && f.regreso! <= sumarDias(e.fin, 60);

export function sugeridas(e: Pick<Evento, "categoria" | "guia" | "inicio" | "fin">, hoy: string): Fechas {
  const v = ventanaEstadia(e.inicio, e.fin, nochesAntes(e)), llegada = v.checkin < hoy ? hoy : v.checkin;
  return { llegada, regreso: v.checkout > llegada ? v.checkout : sumarDias(llegada, 1) };
}

/** Las fechas que elegiste para cada carrera, solo en este navegador. */
const CLAVE = "luanna-viajes";
function todas(): Record<string, Fechas> { try { return Object(JSON.parse(localStorage.getItem(CLAVE) ?? "{}")) as Record<string, Fechas>; } catch { return {}; } }
export function leerFechas(e: Pick<Evento, "slug" | "inicio" | "fin">, hoy: string): Fechas | null { const f = Object(todas()[e.slug]) as Partial<Fechas>; return fechasValen(e, f, hoy) ? { llegada: f.llegada, regreso: f.regreso } : null; }
export function guardarFechas(slug: string, f: Fechas): void {
  const { [slug]: _, ...otras } = todas();
  try { localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries([...Object.entries(otras), [slug, f]].slice(-20)))); } catch { /* Solo es una comodidad. */ }
}

export interface Dia { desde: string; hasta: string; titulo: string; texto: string; carrera?: boolean }

/** Del día que llegas al que vuelves. Los días iguales seguidos van en una sola línea. */
export function diaADia(e: Pick<Evento, "categoria" | "guia" | "inicio" | "fin" | "ciudad">, { llegada, regreso }: Fechas): Dia[] {
  const bici = CON_BICI.includes(e.categoria), altura = (e.guia?.alt ?? 0) >= ALTA, vispera = sumarDias(e.inicio, -1), varios = e.fin > e.inicio;
  const dias: Dia[] = [], pon = (desde: string, hasta: string, titulo: string, texto: string, carrera?: boolean) => { if (desde <= hasta) dias.push({ desde, hasta, titulo, texto, ...(carrera && { carrera }) }); };
  if (llegada < vispera) {
    pon(llegada, llegada, `Llegas a ${e.ciudad}`, altura ? "Toma agua y descansa: vas a sentir la altura." : bici ? "Arma la bici y revisa que todo llegó bien." : "Instálate y camina un poco.");
    pon(sumarDias(llegada, 1), sumarDias(vispera, -1), "Días tranquilos", altura ? "Entrena suave mientras te adaptas a la altura." : bici ? "Sal a rodar suave y conoce parte del recorrido." : "Un trote suave y conoce la zona.");
  }
  if (llegada <= vispera) pon(vispera, vispera, llegada === vispera ? `Llegas a ${e.ciudad}` : "La víspera", "Recoge tu número, deja todo listo y cena temprano. Confirma el horario de entrega en la web oficial.");
  const fin = e.fin < regreso ? e.fin : regreso;
  pon(e.inicio, fin < e.inicio ? e.inicio : fin, varios ? "Días de competencia" : "Día de la carrera", `${varios ? "Confirma qué día te toca. " : ""}Desayuna lo de siempre y sal con tiempo.${regreso <= e.fin ? " Ese día también vuelves: deja margen para el viaje." : ""}`, true);
  if (regreso > e.fin) {
    pon(sumarDias(e.fin, 1), sumarDias(regreso, -1), "Descanso y paseo", "Camina suave, come bien y conoce la ciudad.");
    pon(regreso, regreso, "Vuelves a casa", bici ? "Desarma la bici con calma antes de salir." : "Muévete un poco durante el viaje para soltar las piernas.");
  }
  return dias;
}
