import type { Categoria } from "./eventos-types";
import { cifras, type Corrida } from "./historial";

export interface Resumen { anio: string; lista: Corrida[]; carreras: number; paises: number; deportes: number; deporte: Categoria }
/** El año que termina (diciembre) o el que acaba de terminar (enero). El resto del año, nada. */
export function resumenAnual(corridas: Corrida[], hoy: string): Resumen | null {
  const mes = hoy.slice(5, 7), anio = mes === "12" ? hoy.slice(0, 4) : mes === "01" ? String(Number(hoy.slice(0, 4)) - 1) : null;
  const lista = anio ? corridas.filter((c) => c.inicio.startsWith(anio)).sort((a, b) => b.inicio.localeCompare(a.inicio)) : [];
  if (!anio || !lista.length) return null;
  const n = new Map<Categoria, number>();
  for (const c of lista) n.set(c.categoria, (n.get(c.categoria) ?? 0) + 1);
  return { anio, lista, ...cifras(lista), deporte: [...n].sort((a, b) => b[1] - a[1])[0][0] };
}
