import { CATEGORIAS, type Categoria, type Evento } from "./eventos-types";
import { nombreMes } from "./fechas";
import { slugPais } from "./por-pais";

/** Con menos carreras la página no aporta más que la de la carrera: existe, pero no se anuncia. */
export const MIN_CIUDAD = 2, MIN_MES = 3;
export interface Grupo { slug: string; nombre: string; lista: Evento[] }

function agrupar(lista: Evento[], clave: (e: Evento) => { slug: string; nombre: string }): Grupo[] {
  const m = new Map<string, Grupo>();
  for (const e of lista) { const k = clave(e), g = m.get(k.slug) ?? { ...k, lista: [] }; g.lista.push(e); m.set(k.slug, g); }
  return [...m.values()];
}
/** Con el país en la dirección: hay una Córdoba en Argentina y otra en España. */
export const slugCiudad = (e: Pick<Evento, "ciudad" | "pais">) => `${slugPais(e.ciudad)}-${slugPais(e.pais)}`;
/** "2027-03" → "marzo-2027". */
export const slugMes = (mes: string) => nombreMes(mes).toLowerCase().replace(" ", "-");
export const esSlugMes = (s: string) => /^(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)-20\d\d$/.test(s);

export const ciudades = (proximas: Evento[]) => agrupar(proximas, (e) => ({ slug: slugCiudad(e), nombre: e.ciudad })).sort((a, b) => b.lista.length - a.lista.length || a.nombre.localeCompare(b.nombre, "es"));
/** En orden de fecha, porque `proximas` ya lo está. */
export const meses = (proximas: Evento[], deporte?: Categoria) => agrupar(deporte ? proximas.filter((e) => e.categoria === deporte) : proximas, (e) => ({ slug: slugMes(e.inicio.slice(0, 7)), nombre: nombreMes(e.inicio.slice(0, 7)) }));
export const porDeporte = (lista: Evento[]) => CATEGORIAS.map((c) => ({ c, lista: lista.filter((e) => e.categoria === c) })).filter((g) => g.lista.length);
/** El deporte con más carreras: le da el color a la página. */
export const principal = (lista: Evento[]): Categoria => porDeporte(lista).sort((a, b) => b.lista.length - a.lista.length)[0].c;
/** "marzo de 2027", para usar dentro de una frase. */
export const mesEnFrase = (nombre: string) => nombre.toLowerCase().replace(" ", " de ");
