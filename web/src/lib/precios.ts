import nombres from "../../data/aerolineas.json";
import { sumarDias } from "./fechas";

/**
 * Vuelos ida y vuelta de referencia, por persona. Vienen de búsquedas recientes
 * de otros viajeros en Aviasales (Travelpayouts): no son todos los que hay, y el
 * precio puede haber cambiado. Requiere TRAVELPAYOUTS_TOKEN.
 */
export interface Vuelo { usd: number; aerolinea: string; ida: string; vuelta: string; escalas: number }
export interface Vuelos { /** El más bajo de la lista; sin lista, el del mes como referencia. */ desde: number | null; vuelos: Vuelo[] }
export const hayPrecios = () => Boolean(process.env.TRAVELPAYOUTS_TOKEN);

const VIGENCIA_MS = 6 * 60 * 60_000, MAX = 5, MARGEN = 10;
const memoria = new Map<string, { vuelos: Vuelo[]; hasta: number }>();
const FECHA = /^20\d\d-\d\d-\d\d/;

function leer(x: Record<string, unknown>): Vuelo | null {
  const usd = Math.round(Number(x.price)), ida = String(x.departure_at ?? ""), vuelta = String(x.return_at ?? "");
  if (!(usd >= 10 && usd < 20_000) || !FECHA.test(ida) || !FECHA.test(vuelta)) return null;
  const codigo = String(x.airline ?? "");
  return { usd, aerolinea: (nombres as Record<string, string>)[codigo] ?? "Varias aerolíneas", ida: ida.slice(0, 10), vuelta: vuelta.slice(0, 10), escalas: Math.max(Number(x.transfers) || 0, Number(x.return_transfers) || 0) };
}

/** `ida` y `vuelta` pueden ser un día (YYYY-MM-DD) o un mes (YYYY-MM). */
async function buscar(origen: string, destino: string, ida: string, vuelta: string): Promise<Vuelo[]> {
  const clave = [origen, destino, ida, vuelta].join(), m = memoria.get(clave);
  if (m && m.hasta > Date.now()) return m.vuelos;
  const q = new URLSearchParams({ origin: origen, destination: destino, departure_at: ida, return_at: vuelta, one_way: "false", currency: "usd", sorting: "price", limit: ida.length === 7 ? "200" : "20" });
  const r = await fetch(`https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${q}`, { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN! }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Travelpayouts respondió ${r.status}`);
  const vuelos = (((await r.json()) as { data?: Record<string, unknown>[] }).data ?? []).map(leer).filter((v): v is Vuelo => v !== null);
  if (memoria.size > 500) memoria.clear();
  memoria.set(clave, { vuelos, hasta: Date.now() + VIGENCIA_MS });
  return vuelos;
}

/**
 * Entran primero los de las fechas elegidas y luego los del mes que dejan llegar al
 * menos un día antes de la competencia y volver después. Salen por precio.
 */
export async function buscarVuelos(origen: string, destino: string, ida: string, vuelta: string, carrera: { inicio: string; fin: string }): Promise<Vuelos> {
  const [dia, mes] = await Promise.all([buscar(origen, destino, ida, vuelta), buscar(origen, destino, ida.slice(0, 7), vuelta.slice(0, 7))]);
  const exacto = (v: Vuelo) => v.ida === ida && v.vuelta === vuelta;
  const sirve = (v: Vuelo) => v.ida < carrera.inicio && v.ida >= sumarDias(carrera.inicio, -MARGEN) && v.vuelta > carrera.fin && v.vuelta <= sumarDias(carrera.fin, MARGEN);
  const vistos = new Set<string>(), porPrecio = (a: Vuelo, b: Vuelo) => a.usd - b.usd;
  const unicos = [...dia, ...mes].sort(porPrecio).filter((v) => { const k = [v.aerolinea, v.ida, v.vuelta, v.escalas].join(); return !vistos.has(k) && Boolean(vistos.add(k)); });
  const tuyos = unicos.filter(exacto), otros = unicos.filter((v) => !exacto(v) && sirve(v));
  const vuelos = [...tuyos.slice(0, MAX), ...otros.slice(0, Math.max(0, MAX - tuyos.length))].sort(porPrecio);
  return { desde: (vuelos[0] ?? unicos[0])?.usd ?? null, vuelos };
}
