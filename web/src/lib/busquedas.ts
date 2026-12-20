import { ETIQUETA_CATEGORIA, esCategoria, type Categoria, type Evento } from "./eventos-types";
import { nombreMes, sumarDias } from "./fechas";

/** Lo que alguien quiere seguir: "trail en Perú y Chile, en abril" (ver migrations/008_calendario_novedades.sql). */
export interface Filtro { deportes: Categoria[]; paises: string[]; meses: number[] }

export const MAX_FILTROS = 5, MAX_EN_CORREO = 5;
const unicos = <T,>(x: unknown, vale: (v: unknown) => v is T): T[] => [...new Set((Array.isArray(x) ? x : []).filter(vale))];

/** Sin deporte ni país sería un correo para todo el mundo: eso no se acepta. */
export function validarFiltro(x: unknown): Filtro {
  const f = Object(x) as Record<string, unknown>;
  const deportes = unicos(f.deportes, (d): d is Categoria => typeof d === "string" && esCategoria(d)).sort();
  const paises = unicos(f.paises, (p): p is string => typeof p === "string" && /^[A-Z]{2}$/.test(p)).sort().slice(0, 30);
  const meses = unicos(f.meses, (m): m is number => Number.isInteger(m) && (m as number) >= 1 && (m as number) <= 12).sort((a, b) => a - b);
  if (!deportes.length && !paises.length) throw new Error("Elige un deporte o un país.");
  return { deportes, paises, meses };
}

const mesesDe = (e: Pick<Evento, "inicio" | "fin">) => [Number(e.inicio.slice(5, 7)), Number(e.fin.slice(5, 7))];
export const coincide = (e: Evento, f: Filtro) => (!f.deportes.length || f.deportes.includes(e.categoria)) && (!f.paises.length || f.paises.includes(e.iso)) && (!f.meses.length || mesesDe(e).some((m) => f.meses.includes(m)));

const regiones = new Intl.DisplayNames("es", { type: "region" });
const pais = (iso: string) => (iso === "HK" ? "Hong Kong" : regiones.of(iso) ?? iso);
const juntar = (x: string[]) => (x.length < 2 ? x[0] ?? "" : `${x.slice(0, -1).join(", ")} ${/^h?i(?![aeou])/i.test(x[x.length - 1]) ? "e" : "y"} ${x[x.length - 1]}`);
const mes = (m: number) => nombreMes(`2000-${String(m).padStart(2, "0")}`).split(" ")[0].toLowerCase();

/** "Trail running en Chile y Perú, en abril" */
export function describir(f: Filtro): string {
  const que = f.deportes.length ? juntar(f.deportes.map((d) => ETIQUETA_CATEGORIA[d])) : "Competencias";
  return `${que}${f.paises.length ? ` en ${juntar(f.paises.map(pais))}` : ""}${f.meses.length ? `, en ${juntar(f.meses.map(mes))}` : ""}`;
}
/** Por qué le llega esta: "Trail running en Chile, en abril" */
export const motivo = (e: Evento) => describir({ deportes: [e.categoria], paises: [e.iso], meses: [mesesDe(e)[0]] });

/** Las que aparecieron después de `desde`, con tiempo para organizar el viaje. De la más próxima a la más lejana. */
export function nuevasPara(filtros: Filtro[], eventos: Evento[], vistos: Map<string, number>, desde: number, hoy: string): Evento[] {
  return eventos.filter((e) => e.inicio > sumarDias(hoy, 14) && (vistos.get(e.slug) ?? 0) > desde && filtros.some((f) => coincide(e, f))).sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/** Un vuelo "bajó" si cuesta al menos 10 % menos que lo que la persona ya vio. */
export const bajo = (antes: number, ahora: number | null): ahora is number => ahora !== null && ahora <= antes * 0.9;
