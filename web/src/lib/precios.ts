import nombres from "../../data/aerolineas.json";
import { sumarDias } from "./fechas";

/**
 * Vuelos de referencia, por persona: ida y vuelta juntas o en dos compras (`tramos`). Vienen de búsquedas recientes
 * de otros viajeros en Aviasales (Travelpayouts): no son todos los que hay, y el
 * precio puede haber cambiado. Requiere TRAVELPAYOUTS_TOKEN.
 */
export interface Vuelo { usd: number; aerolinea: string | null; ida: string; vuelta: string; escalas: number; tramos?: [Tramo, Tramo] }
export interface Tramo { usd: number; aerolinea: string | null; fecha: string; escalas: number }
export interface Vuelos { /** El más bajo de la lista; sin lista, el del mes como referencia. */ desde: number | null; vuelos: Vuelo[] }
export const hayPrecios = () => Boolean(process.env.TRAVELPAYOUTS_TOKEN);

const VIGENCIA_MS = 6 * 60 * 60_000, MAX = 5, MAX_TRAMOS = 3, MARGEN = 10;
const memoria = new Map<string, { vuelos: Vuelo[]; hasta: number }>();
const FECHA = /^20\d\d-\d\d-\d\d/;

function leer(x: Record<string, unknown>, soloIda = false): Vuelo | null {
  const usd = Math.round(Number(x.price ?? x.value)), ida = String(x.departure_at ?? x.depart_date ?? ""), vuelta = soloIda ? ida : String(x.return_at ?? x.return_date ?? "");
  if (!(usd >= 10 && usd < 20_000) || !FECHA.test(ida) || !FECHA.test(vuelta)) return null;
  return { usd, aerolinea: (nombres as Record<string, string>)[String(x.airline ?? "")] ?? null, ida: ida.slice(0, 10), vuelta: vuelta.slice(0, 10), escalas: Math.max(Number(x.transfers ?? x.number_of_changes) || 0, Number(x.return_transfers) || 0) };
}

async function pedir(ruta: string, datos: Record<string, string>): Promise<Vuelo[]> {
  const clave = `${ruta}?${new URLSearchParams({ ...datos, currency: "usd" })}`, m = memoria.get(clave);
  if (m && m.hasta > Date.now()) return m.vuelos;
  const r = await fetch(`https://api.travelpayouts.com/${clave}`, { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN! }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Travelpayouts respondió ${r.status}`);
  const { data } = (await r.json()) as { data?: unknown };
  const vuelos = (Array.isArray(data) ? data : []).map((x) => leer(x, datos.one_way === "true")).filter((v): v is Vuelo => v !== null);
  if (memoria.size > 500) memoria.clear();
  memoria.set(clave, { vuelos, hasta: Date.now() + VIGENCIA_MS });
  return vuelos;
}

/** Las parejas más baratas de una ida y una vuelta sueltas, una por cada par de fechas. */
function combinar(idas: Vuelo[], vueltas: Vuelo[]): Vuelo[] {
  const baratos = (vs: Vuelo[]) => {
    const dias = new Map<string, Vuelo>();
    for (const v of vs) if (v.usd < (dias.get(v.ida)?.usd ?? Infinity)) dias.set(v.ida, v);
    return [...dias.values()];
  };
  const tramo = (v: Vuelo): Tramo => ({ usd: v.usd, aerolinea: v.aerolinea, fecha: v.ida, escalas: v.escalas });
  const regresos = baratos(vueltas);
  return baratos(idas).flatMap((i) => regresos.map((v): Vuelo => ({ usd: i.usd + v.usd, aerolinea: null, ida: i.ida, vuelta: v.ida, escalas: Math.max(i.escalas, v.escalas), tramos: [tramo(i), tramo(v)] })));
}

const meses = (a: string, b: string) => [...new Set([a.slice(0, 7), b.slice(0, 7)])];

/**
 * Entran primero los de las fechas elegidas y luego los que dejan llegar al menos
 * un día antes de la competencia y volver después. Salen por precio. Hasta tres
 * pueden ser ida y vuelta por separado, si no hay algo igual o más barato junto.
 *
 * `pais` es el de salida (ISO, dos letras): sin él, Travelpayouts solo mira las
 * búsquedas hechas en Rusia. Se suman ambas porque cada una ve vuelos distintos.
 */
export async function buscarVuelos(origen: string, destino: string, ida: string, vuelta: string, carrera: { inicio: string; fin: string }, pais?: string, /** Solo tres consultas: para la tarea programada. */ ligero = false): Promise<Vuelos> {
  const desdeIda = sumarDias(carrera.inicio, -MARGEN), hastaVuelta = sumarDias(carrera.fin, MARGEN), ruta = { origin: origen, destination: destino };
    const mercados = ligero ? [pais?.toLowerCase() ?? "ru"] : [...new Set([pais?.toLowerCase() ?? "ru", "ru"])];
  const base = { one_way: "false", sorting: "price", limit: "1000" }, V3 = "aviasales/v3/prices_for_dates";
  const mesesIda = ligero ? [ida.slice(0, 7)] : meses(desdeIda, sumarDias(carrera.inicio, -1)), mesesVuelta = ligero ? [vuelta.slice(0, 7)] : meses(sumarDias(carrera.fin, 1), hastaVuelta);
  const sueltos = (origin: string, destination: string, cuando: string[]) => Promise.allSettled(mercados.flatMap((market) => cuando.map((departure_at) => pedir(V3, { origin, destination, departure_at, ...base, one_way: "true", market }))))
    .then((ps) => ps.flatMap((p) => (p.status === "fulfilled" ? p.value : [])));
  const idasP = sueltos(origen, destino, [...new Set([ida.slice(0, 7), ...mesesIda])]), vueltasP = sueltos(destino, origen, [...new Set([vuelta.slice(0, 7), ...mesesVuelta])]);
  const pares = [...(ligero ? [] : [[ida, vuelta]]), ...mesesIda.flatMap((i) => mesesVuelta.map((v) => [i, v]))];
  const partes = await Promise.allSettled([
    ...mercados.flatMap((market) => pares.map(([i, v]) => pedir(V3, { ...ruta, departure_at: i, return_at: v, ...base, market }))),
    ...(ligero ? [] : [pedir("v2/prices/week-matrix", { ...ruta, depart_date: ida, return_date: vuelta, show_to_affiliates: "false" })]),
  ]);
  const bien = partes.filter((p) => p.status === "fulfilled");
  if (!bien.length) throw (partes[0] as PromiseRejectedResult).reason;
  const exacto = (v: Vuelo) => v.ida === ida && v.vuelta === vuelta;
  const sirve = (v: Vuelo) => v.ida < carrera.inicio && v.ida >= desdeIda && v.vuelta > carrera.fin && v.vuelta <= hastaVuelta;
  const porPrecio = (a: Vuelo, b: Vuelo) => a.usd - b.usd, vistos = new Set<string>();
  const todos = bien.flatMap((p) => p.value), conNombre = new Set(todos.filter((v) => v.aerolinea).map((v) => v.ida + v.vuelta));
  const unicos = todos.filter((v) => v.aerolinea || !conNombre.has(v.ida + v.vuelta)).sort(porPrecio)
    .filter((v) => { const k = [v.aerolinea, v.ida, v.vuelta, v.escalas].join(); return !vistos.has(k) && Boolean(vistos.add(k)); });
  const llega = (f: string) => f === ida || (f < carrera.inicio && f >= desdeIda), vuelve = (f: string) => f === vuelta || (f > carrera.fin && f <= hastaVuelta);
  const juntos = unicos.filter((v) => exacto(v) || sirve(v)), minimo = new Map<string, number>();
  for (const v of juntos) minimo.set(v.ida + v.vuelta, Math.min(v.usd, minimo.get(v.ida + v.vuelta) ?? Infinity));
  const [idas, vueltas] = await Promise.all([idasP, vueltasP]);
  const porTramo = combinar(idas.filter((v) => llega(v.ida)), vueltas.filter((v) => vuelve(v.ida)))
    .filter((v) => (exacto(v) || sirve(v)) && v.usd < (minimo.get(v.ida + v.vuelta) ?? Infinity)).sort((a, b) => Number(exacto(b)) - Number(exacto(a)) || porPrecio(a, b)).slice(0, MAX_TRAMOS);
  const opciones = [...juntos, ...porTramo].sort(porPrecio);
  const tuyos = opciones.filter(exacto), otros = opciones.filter((v) => !exacto(v));
  const vuelos = [...tuyos.slice(0, MAX), ...otros.slice(0, Math.max(0, MAX - tuyos.length))].sort(porPrecio);
  return { desde: (vuelos[0] ?? unicos[0])?.usd ?? null, vuelos };
}
