import type { Categoria, Evento } from "./eventos-types";
import { distanciaKm } from "./parecidas";

/** De tres a ocho semanas antes: da tiempo de recuperarse y todavía sirve para ajustar. */
const MIN_DIAS = 21, MAX_DIAS = 56, RADIO_KM = 1500;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** En triatlón y parecidos sirve una de una sola disciplina. */
const SIRVE: Partial<Record<Categoria, readonly Categoria[]>> = {
  triatlon: ["triatlon", "running", "ciclismo", "natacion"], duatlon: ["duatlon", "running", "ciclismo"], acuatlon: ["acuatlon", "running", "natacion"], acuabike: ["acuabike", "ciclismo", "natacion"],
};

/** "Distancias: maratón, 15K y 4,2K" → [42, 15, 4.2]. Vacío si la fuente no lo dice. */
export function kilometros(detalle = ""): number[] {
  const d = detalle.toLowerCase(), media = /media marat/.test(d), entera = /marat/.test(d.replace(/media marat[oó]n/g, ""));
  return [...new Set([...(entera ? [42] : []), ...(media ? [21] : []), ...[...d.matchAll(/(\d+(?:[.,]\d+)?)\s*k\b/g)].map((m) => Number(m[1].replace(",", ".")))])].sort((a, b) => b - a);
}
/** Lo que dice la fuente o, si calla, el nombre: "Maratón de Miami" no prepara una media. */
const largos = (x: Pick<Evento, "nombre" | "detalle">) => { const k = kilometros(x.detalle); return k.length ? k : kilometros(x.nombre); };
/** Tiene alguna distancia bastante más corta que la meta. Si no se sabe, se deja pasar y el texto lo advierte. */
const masCorta = (e: Evento, x: Evento) => {
  const meta = largos(e)[0], otras = largos(x);
  return e.categoria === "hyrox" || e.categoria !== x.categoria || !otras.length || otras.some((k) => k <= (meta ?? 42) * 0.75);
};

export type Previa = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "iso" | "lat" | "lng">;
/** Las que caen en esas semanas, sin mirar todavía desde dónde viaja la persona. */
export function candidatas(e: Evento, proximas: Evento[], hoy: string): Previa[] {
  return proximas.filter((x) => { const d = dias(x.fin, e.inicio); return x.slug !== e.slug && x.inicio > hoy && d >= MIN_DIAS && d <= MAX_DIAS && (SIRVE[e.categoria] ?? [e.categoria]).includes(x.categoria) && masCorta(e, x); })
    .map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, lat, lng }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, lat: +lat.toFixed(2), lng: +lng.toFixed(2) }));
}
/** Las dos más cercanas a `desde`: tu ciudad o, si no se sabe, la sede. Lejos no se propone nada. */
export function cercanas(lista: Previa[], desde: Pick<Evento, "lat" | "lng">): Previa[] {
  return lista.map((x) => ({ x, km: distanciaKm(x, desde) })).filter((y) => y.km <= RADIO_KM).sort((a, b) => a.km - b.km).slice(0, 2).map((y) => y.x);
}
export const semanasAntes = (x: Pick<Evento, "fin">, inicio: string) => `${Math.round(dias(x.fin, inicio) / 7)} semanas antes`;
