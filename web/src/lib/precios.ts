/**
 * Precio de referencia de un vuelo ida y vuelta, por persona. Viene de
 * búsquedas recientes de otros viajeros en Aviasales (Travelpayouts), así que
 * siempre se muestra como "desde". Requiere TRAVELPAYOUTS_TOKEN.
 */
export interface Precio { usd: number; exacto: boolean }
export const hayPrecios = () => Boolean(process.env.TRAVELPAYOUTS_TOKEN);

const VIGENCIA_MS = 6 * 60 * 60_000;
const memoria = new Map<string, { precio: Precio | null; hasta: number }>();

async function menor(origen: string, destino: string, ida: string, vuelta: string): Promise<number | null> {
  const q = new URLSearchParams({ origin: origen, destination: destino, departure_at: ida, return_at: vuelta, one_way: "false", currency: "usd", sorting: "price", limit: "5" });
  const r = await fetch(`https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${q}`, { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN! }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Travelpayouts respondió ${r.status}`);
  const datos = ((await r.json()) as { data?: { price?: unknown }[] }).data ?? [];
  const validos = datos.map((d) => Number(d.price)).filter((n) => n >= 10 && n < 20_000);
  return validos.length ? Math.round(Math.min(...validos)) : null;
}

/** Primero las fechas exactas; si nadie las buscó, el mismo mes. null = no hay dato. */
export async function precioVuelo(origen: string, destino: string, ida: string, vuelta: string): Promise<Precio | null> {
  const clave = [origen, destino, ida, vuelta].join();
  const m = memoria.get(clave);
  if (m && m.hasta > Date.now()) return m.precio;
  const dia = await menor(origen, destino, ida, vuelta);
  const mes = dia === null ? await menor(origen, destino, ida.slice(0, 7), vuelta.slice(0, 7)) : null;
  const precio = dia !== null ? { usd: dia, exacto: true } : mes !== null ? { usd: mes, exacto: false } : null;
  if (memoria.size > 500) memoria.clear();
  memoria.set(clave, { precio, hasta: Date.now() + VIGENCIA_MS });
  return precio;
}
