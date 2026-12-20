import nombres from "../../data/aerolineas.json";
import { sumarDias } from "./fechas";

/**
 * Vuelos ida y vuelta de referencia, por persona. Vienen de búsquedas recientes
 * de otros viajeros en Aviasales (Travelpayouts): no son todos los que hay, y el
 * precio puede haber cambiado. Requiere TRAVELPAYOUTS_TOKEN.
 */
export interface Vuelo { usd: number; aerolinea: string | null; ida: string; vuelta: string; escalas: number }
export interface Vuelos { /** El más bajo de la lista; sin lista, el del mes como referencia. */ desde: number | null; vuelos: Vuelo[] }
export const hayPrecios = () => Boolean(process.env.TRAVELPAYOUTS_TOKEN);

const VIGENCIA_MS = 6 * 60 * 60_000, MAX = 5, MARGEN = 10;
const memoria = new Map<string, { vuelos: Vuelo[]; hasta: number }>();
const FECHA = /^20\d\d-\d\d-\d\d/;

function leer(x: Record<string, unknown>): Vuelo | null {
  const usd = Math.round(Number(x.price ?? x.value)), ida = String(x.departure_at ?? x.depart_date ?? ""), vuelta = String(x.return_at ?? x.return_date ?? "");
  if (!(usd >= 10 && usd < 20_000) || !FECHA.test(ida) || !FECHA.test(vuelta)) return null;
  return { usd, aerolinea: (nombres as Record<string, string>)[String(x.airline ?? "")] ?? null, ida: ida.slice(0, 10), vuelta: vuelta.slice(0, 10), escalas: Math.max(Number(x.transfers ?? x.number_of_changes) || 0, Number(x.return_transfers) || 0) };
}

async function pedir(ruta: string, datos: Record<string, string>): Promise<Vuelo[]> {
  const clave = `${ruta}?${new URLSearchParams({ ...datos, currency: "usd" })}`, m = memoria.get(clave);
  if (m && m.hasta > Date.now()) return m.vuelos;
  const r = await fetch(`https://api.travelpayouts.com/${clave}`, { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN! }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Travelpayouts respondió ${r.status}`);
  const { data } = (await r.json()) as { data?: unknown };
  const vuelos = (Array.isArray(data) ? data : []).map(leer).filter((v): v is Vuelo => v !== null);
  if (memoria.size > 500) memoria.clear();
  memoria.set(clave, { vuelos, hasta: Date.now() + VIGENCIA_MS });
  return vuelos;
}

const meses = (a: string, b: string) => [...new Set([a.slice(0, 7), b.slice(0, 7)])];

/**
 * Entran primero los de las fechas elegidas y luego los que dejan llegar al menos
 * un día antes de la competencia y volver después. Salen por precio.
 *
 * `pais` es el de salida (ISO, dos letras): sin él, Travelpayouts solo mira las
 * búsquedas hechas en Rusia. Se suman ambas porque cada una ve vuelos distintos.
 */
export async function buscarVuelos(origen: string, destino: string, ida: string, vuelta: string, carrera: { inicio: string; fin: string }, pais?: string): Promise<Vuelos> {
  const desdeIda = sumarDias(carrera.inicio, -MARGEN), hastaVuelta = sumarDias(carrera.fin, MARGEN), ruta = { origin: origen, destination: destino };
  const pares = [[ida, vuelta], ...meses(desdeIda, sumarDias(carrera.inicio, -1)).flatMap((i) => meses(sumarDias(carrera.fin, 1), hastaVuelta).map((v) => [i, v]))];
  const mercados = [...new Set([pais?.toLowerCase() ?? "ru", "ru"])];
  const partes = await Promise.allSettled([
    ...mercados.flatMap((market) => pares.map(([i, v]) => pedir("aviasales/v3/prices_for_dates", { ...ruta, departure_at: i, return_at: v, one_way: "false", sorting: "price", limit: "1000", market }))),
    pedir("v2/prices/week-matrix", { ...ruta, depart_date: ida, return_date: vuelta, show_to_affiliates: "false" }),
  ]);
  const bien = partes.filter((p) => p.status === "fulfilled");
  if (!bien.length) throw (partes[0] as PromiseRejectedResult).reason;
  const exacto = (v: Vuelo) => v.ida === ida && v.vuelta === vuelta;
  const sirve = (v: Vuelo) => v.ida < carrera.inicio && v.ida >= desdeIda && v.vuelta > carrera.fin && v.vuelta <= hastaVuelta;
  const porPrecio = (a: Vuelo, b: Vuelo) => a.usd - b.usd, vistos = new Set<string>();
  const todos = bien.flatMap((p) => p.value), conNombre = new Set(todos.filter((v) => v.aerolinea).map((v) => v.ida + v.vuelta));
  const unicos = todos.filter((v) => v.aerolinea || !conNombre.has(v.ida + v.vuelta)).sort(porPrecio)
    .filter((v) => { const k = [v.aerolinea, v.ida, v.vuelta, v.escalas].join(); return !vistos.has(k) && Boolean(vistos.add(k)); });
  const tuyos = unicos.filter(exacto), otros = unicos.filter((v) => !exacto(v) && sirve(v));
  const vuelos = [...tuyos.slice(0, MAX), ...otros.slice(0, Math.max(0, MAX - tuyos.length))].sort(porPrecio);
  return { desde: (vuelos[0] ?? unicos[0])?.usd ?? null, vuelos };
}
