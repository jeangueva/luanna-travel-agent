import type { Evento } from "./eventos-types";
import { serieDe } from "./notas";

const R = 6371, rad = (g: number) => (g * Math.PI) / 180;
export function distanciaKm(a: Pick<Evento, "lat" | "lng">, b: Pick<Evento, "lat" | "lng">): number {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
/** Mismo deporte, cerca en fecha y en el mapa. Un mes pesa lo mismo que 1.500 km. */
export function parecidas(e: Evento, eventos: Evento[], hoy: string, n = 3): Evento[] {
  const desde = Date.parse(e.inicio < hoy ? hoy : e.inicio);
  const lejos = (x: Evento) => Math.abs(Date.parse(x.inicio) - desde) / 864e5 / 30 + distanciaKm(e, x) / 1500;
  return eventos.filter((x) => x.categoria === e.categoria && x.inicio > hoy && serieDe(x.slug) !== serieDe(e.slug)).sort((a, b) => lejos(a) - lejos(b)).slice(0, n);
}
