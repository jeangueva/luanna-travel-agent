/**
 * Las fechas llegan como YYYY-MM-DD y describen un día civil en la sede, no un
 * instante. `new Date("2026-11-07")` las interpreta en UTC, así que en Lima
 * (UTC-5) el evento se muestra el 6 de noviembre. Componer la fecha a mano en
 * hora local evita ese corrimiento de un día.
 */
export function aFechaLocal(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function fechaLarga(iso: string): string {
  const d = aFechaLocal(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

export function fechaCorta(iso: string): string {
  const d = aFechaLocal(iso);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

/** Suma días en calendario local, sin cruzar por UTC. */
export function sumarDias(iso: string, dias: number): string {
  const d = aFechaLocal(iso);
  d.setDate(d.getDate() + dias);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function diasFaltantes(iso: string, desde = new Date()): number {
  const objetivo = aFechaLocal(iso).getTime();
  const hoy = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate()).getTime();
  return Math.round((objetivo - hoy) / 86400000);
}

/** "2027-04" → "Abril 2027" */
export function nombreMes(mes: string): string {
  const n = MESES[Number(mes.slice(5, 7)) - 1];
  return `${n[0].toUpperCase()}${n.slice(1)} ${mes.slice(0, 4)}`;
}

/** "7 mar 2027", "5 – 7 mar 2027" o "30 abr – 2 may 2027". */
export function rangoFechas(inicio: string, fin: string): string {
  if (inicio === fin) return fechaCorta(inicio);
  const [a, b] = [aFechaLocal(inicio), aFechaLocal(fin)];
  if (a.getFullYear() !== b.getFullYear()) return `${fechaCorta(inicio)} – ${fechaCorta(fin)}`;
  const mes = a.getMonth() === b.getMonth() ? "" : ` ${MESES[a.getMonth()].slice(0, 3)}`;
  return `${a.getDate()}${mes} – ${fechaCorta(fin)}`;
}

/** Hoy en UTC. Está aquí para que lo use el navegador sin cargar el calendario. */
export const hoyISO = () => new Date().toISOString().slice(0, 10);
