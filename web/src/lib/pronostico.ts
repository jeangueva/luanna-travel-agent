import type { Evento } from "./eventos-types";
import { sumarDias } from "./fechas";
import type { Pronostico } from "./pronostico-tipos";

/** MET Norway da unos 9 días; el último llega incompleto. */
const DIAS = 8;
const HORA = 3600_000;

interface Paso { time: string; data: { instant: { details: { air_temperature?: number; wind_speed?: number } }; next_1_hours?: Tramo; next_6_hours?: Tramo } }
interface Tramo { details?: { precipitation_amount?: number; air_temperature_max?: number; air_temperature_min?: number } }

/** Resume el día `dia` en la sede. null si el pronóstico no lo cubre entero. */
export function resumir(serie: Paso[], dia: string, lng: number): Pronostico | null {
  // La hora solar basta para saber qué día es allá.
  const inicio = Date.parse(`${dia}T00:00:00Z`) - Math.round(lng / 15) * HORA, fin = inicio + 24 * HORA;
  const temps: number[] = [], vientos: number[] = [];
  let lluvia = 0, cubierto = 0;
  serie.forEach((p, i) => {
    const t = Date.parse(p.time), sig = serie[i + 1] ? Date.parse(serie[i + 1].time) : t;
    const largo = sig - t, tramo = largo <= HORA ? p.data.next_1_hours : p.data.next_6_hours;
    // Los tramos de 6 horas pueden quedar a medias entre dos días: cuenta la parte que toca.
    const dentro = Math.min(sig, fin) - Math.max(t, inicio);
    if (dentro > 0 && tramo?.details) {
      cubierto += dentro;
      lluvia += (tramo.details.precipitation_amount ?? 0) * dentro / largo;
      if (largo > HORA && dentro === largo) for (const x of [tramo.details.air_temperature_max, tramo.details.air_temperature_min]) if (typeof x === "number") temps.push(x);
    }
    const d = p.data.instant.details;
    if (t >= inicio && t < fin) { if (typeof d.air_temperature === "number") temps.push(d.air_temperature); if (typeof d.wind_speed === "number") vientos.push(d.wind_speed); }
  });
  // El mismo día de la carrera ya no vienen las horas pasadas: basta con media jornada.
  if (!temps.length || !vientos.length || cubierto < 12 * HORA) return null;
  const p = { dia, min: Math.round(Math.min(...temps)), max: Math.round(Math.max(...temps)), lluvia: Math.round(lluvia * 10) / 10, viento: Math.round(Math.max(...vientos) * 3.6) };
  return Object.values(p).every((x) => typeof x === "string" || Number.isFinite(x)) ? p : null;
}

/** El primer día de la carrera, o hoy si ya empezó. Falla en silencio: queda el clima habitual. */
export async function pronosticoDe(e: Pick<Evento, "inicio" | "fin" | "lat" | "lng">, hoy: string): Promise<Pronostico | null> {
  const dia = e.inicio < hoy ? hoy : e.inicio;
  if (e.fin < hoy || dia > sumarDias(hoy, DIAS)) return null;
  try {
    // Piden identificarse: METEO_AGENTE puede llevar el dominio. Dos decimales, para aprovechar su caché.
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${e.lat.toFixed(2)}&lon=${e.lng.toFixed(2)}`, {
      headers: { "User-Agent": process.env.METEO_AGENTE || "race-calendar/1.0" }, signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) throw new Error(String(r.status));
    const serie = ((await r.json()) as { properties?: { timeseries?: Paso[] } }).properties?.timeseries;
    return Array.isArray(serie) ? resumir(serie, dia, e.lng) : null;
  } catch (err) { console.warn("pronóstico:", err instanceof Error ? err.message : err); return null; }
}
