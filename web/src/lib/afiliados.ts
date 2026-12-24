import type { Categoria, Evento } from "./eventos-types";
import { sumarDias } from "./fechas";

/**
 * Ventana de estadía por defecto: entrar la víspera y salir el día después.
 * Nadie llega la mañana de una carrera que arranca 06:00, y casi nadie viaja
 * dos horas después de cruzar la meta.
 */
export const NOCHES_ANTES = 1;
export const NOCHES_DESPUES = 1;

/** Hay eventos que duran una semana o más, pero cada persona compite uno o dos días. */
const DIAS_MAXIMOS = 3;

export const CON_BICI: readonly Categoria[] = ["ciclismo", "triatlon", "duatlon", "acuabike"];
/** Desde esta altura (m) la mayoría la siente si viene del nivel del mar. */
export const ALTA = 2000;

/** Noches antes de la carrera: más con altura o con bici que armar. */
export function nochesAntes(e: Pick<Evento, "categoria" | "guia">): number {
  if ((e.guia?.alt ?? 0) >= ALTA) return 3;
  return CON_BICI.includes(e.categoria) ? 2 : NOCHES_ANTES;
}

export function ventanaEstadia(inicio: string, fin = inicio, antes = NOCHES_ANTES): { checkin: string; checkout: string } {
  const tope = sumarDias(inicio, DIAS_MAXIMOS - 1);
  return {
    checkin: sumarDias(inicio, -antes),
    checkout: sumarDias(fin < tope ? fin : tope, NOCHES_DESPUES),
  };
}

/**
 * Stay22 dibuja su propio mapa de hoteles centrado en un punto. Lo montamos
 * sobre las coordenadas de la partida — no sobre el centro de la ciudad — que
 * es exactamente la pregunta que trae el atleta: qué hay caminando desde acá.
 */
export function urlStay22(args: {
  aid: string;
  lat?: number;
  lng?: number;
  /** En vez de un punto, cuando Stay22 solo reconoce la ciudad. */
  direccion?: string;
  checkin: string;
  checkout: string;
  titulo?: string;
  adultos?: number;
}): string {
  const url = new URL("https://www.stay22.com/embed/gm");
  url.searchParams.set("aid", args.aid);
  if (args.direccion) url.searchParams.set("address", args.direccion);
  else { url.searchParams.set("lat", String(args.lat)); url.searchParams.set("lng", String(args.lng)); }
  url.searchParams.set("checkin", args.checkin);
  url.searchParams.set("checkout", args.checkout);
  url.searchParams.set("maincolor", "3B2116");
  url.searchParams.set("hidebranding", "true");
  // Fechas, personas y lugar se eligen en nuestra página: un segundo calendario dentro del mapa confunde.
  for (const p of ["hidecheckinout", "hideguestpicker", "hidesearchbar"]) url.searchParams.set(p, "true");
  url.searchParams.set("zoom", "14");
  if (args.adultos) url.searchParams.set("adults", String(args.adultos));
  if (args.titulo) url.searchParams.set("venue", args.titulo);
  return url.toString();
}

/**
 * Búsqueda de hoteles en Booking a través de Stay22, que la abre con la ciudad,
 * las fechas y nuestro ID. Reemplaza a Hotellook, cerrado en octubre de 2025.
 */
export function urlHoteles(args: { aid: string; destino: string; checkin: string; checkout: string; adultos?: number }): string {
  const url = new URL("https://www.stay22.com/allez/booking");
  url.searchParams.set("aid", args.aid);
  url.searchParams.set("address", args.destino);
  url.searchParams.set("checkin", args.checkin);
  url.searchParams.set("checkout", args.checkout);
  url.searchParams.set("adults", String(args.adultos ?? 2));
  return url.toString();
}

/**
 * Búsqueda de vuelos ida y vuelta hacia la sede, con la misma forma de ruta
 * que el worker de WhatsApp: ORIGEN DDMM DESTINO DDMM PASAJEROS. El visitante
 * pone su origen; la sede pone el destino y las fechas.
 */
export function urlVuelos(args: {
  marker: string;
  origen: string;
  destino: string;
  ida: string;
  /** Sin vuelta, la búsqueda es solo de ida. */
  vuelta?: string;
  adultos?: number;
}): string {
  const ddmm = (fecha: string) => fecha.slice(8, 10) + fecha.slice(5, 7);
  const ruta = `${args.origen}${ddmm(args.ida)}${args.destino}${args.vuelta ? ddmm(args.vuelta) : ""}${args.adultos ?? 1}`;
  const url = new URL(`https://www.aviasales.com/search/${ruta}`);
  if (args.marker) url.searchParams.set("marker", args.marker);
  return url.toString();
}
