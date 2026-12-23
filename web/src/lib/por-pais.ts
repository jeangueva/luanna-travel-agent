import type { Categoria, Evento } from "./eventos-types";

/** "Estados Unidos" → "estados-unidos". Las competencias terminan en año, así que no chocan. */
export const slugPais = (pais: string) => pais.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export interface PaisConCarreras { slug: string; pais: string; n: number }
/** Países con alguna competencia próxima de ese deporte, con más carreras primero. */
export function paisesDe(proximas: Evento[], categoria: Categoria): PaisConCarreras[] {
  const m = new Map<string, PaisConCarreras>();
  for (const e of proximas) if (e.categoria === categoria) { const p = m.get(e.pais) ?? { slug: slugPais(e.pais), pais: e.pais, n: 0 }; p.n++; m.set(e.pais, p); }
  return [...m.values()].sort((a, b) => b.n - a.n || a.pais.localeCompare(b.pais, "es"));
}

export function carrerasEn(proximas: Evento[], categoria: Categoria, slug: string): { pais: string; lista: Evento[] } | null {
  const lista = proximas.filter((e) => e.categoria === categoria && slugPais(e.pais) === slug);
  return lista.length ? { pais: lista[0].pais, lista } : null;
}

/** "2027" o "2026 y 2027". */
export function anios(lista: Pick<Evento, "inicio">[]): string {
  const a = [...new Set(lista.map((e) => e.inicio.slice(0, 4)))].sort();
  return a.length > 1 ? `${a.slice(0, -1).join(", ")} y ${a.at(-1)}` : a[0] ?? "";
}
