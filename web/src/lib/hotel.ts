/**
 * Cuánto suele costar una noche en un hotel sencillo (tres estrellas,
 * habitación doble), en dólares. Es una estimación propia por país, con
 * ajustes para las ciudades más caras o más baratas que su país: ninguna de
 * nuestras fuentes da precios de hotel. Sirve para darse una idea; el precio
 * real se ve en el mapa.
 */
const POR_PAIS: Record<string, number> = {
  AD: 110, AE: 120, AR: 70, AT: 130, AU: 140, BE: 120, BO: 50, BR: 70, CA: 150, CH: 190, CL: 80, CN: 80, CO: 60,
  CR: 90, CY: 100, CZ: 90, DE: 120, DK: 150, EC: 60, ES: 110, FI: 130, FR: 130, GB: 140, GR: 100, GT: 60, HK: 140,
  HR: 100, ID: 50, IN: 50, IT: 120, JP: 110, KR: 100, LV: 80, MT: 110, MV: 200, MX: 80, MY: 50, NL: 150, NO: 160,
  NZ: 130, PA: 90, PE: 60, PH: 60, PL: 80, PR: 150, PT: 100, PY: 50, RO: 70, SE: 130, SG: 170, SI: 100, SK: 80,
  TH: 50, TR: 70, TW: 90, US: 160, UY: 90, VE: 60, VN: 45, ZA: 70,
};
const POR_CIUDAD: Record<string, number> = {
  "París": 180, "Londres": 200, "Nueva York": 250, "Zúrich": 220, "Ginebra": 220, "Tokio": 140, "Miami": 200,
  "Chicago": 190, "Amsterdam": 200, "Ámsterdam": 200, "Lima": 80, "São Paulo": 80, "Rio de Janeiro": 100, "Río de Janeiro": 100,
  "Dubai": 150, "Dubái": 150, "Cancún": 120, "Puerto Vallarta": 110, "Hong Kong": 160, "Singapur": 180, "Madrid": 120,
  "Barcelona": 150, "Roma": 150, "Venecia": 200, "Sídney": 170, "Sydney": 170, "Buenos Aires": 80, "Santiago": 90,
  "Ciudad de México": 90, "Bogotá": 70, "Ciudad de Panamá": 100, "Pucón": 100, "Florianópolis": 90, "Cusco": 70,
};
const SIN_DATO = 100;

export function nochePromedio(ciudad: string, iso: string): number {
  return POR_CIUDAD[ciudad] ?? POR_PAIS[iso] ?? SIN_DATO;
}

export function noches(llegada: string, salida: string): number {
  return Math.max(0, Math.round((Date.parse(salida) - Date.parse(llegada)) / 864e5));
}

export interface Costo { noches: number; hotel: number; vuelo: number | null; total: number }

/** Por persona. Dos personas comparten habitación; con número impar, sobra una cama. */
export function costoPorPersona({ ciudad, iso, llegada, salida, personas, vuelo }: { ciudad: string; iso: string; llegada: string; salida: string; personas: number; vuelo: number | null }): Costo {
  const n = noches(llegada, salida), habitaciones = Math.ceil(personas / 2);
  const hotel = Math.round((nochePromedio(ciudad, iso) * n * habitaciones) / personas / 10) * 10;
  return { noches: n, hotel, vuelo, total: hotel + (vuelo ?? 0) };
}
