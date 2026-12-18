const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const codigoDe = (a: string) => /\(([A-Z]{3})\)\s*$/.exec(a)?.[1] ?? "";
const ciudadDe = (a: string) => plano(a.split(",")[0]);

/** "bog", "bogota" o "colombia" → "Bogotá, Colombia (BOG)". Primero el código, luego la ciudad y al final el país. */
export function buscarAeropuertos(lista: string[], texto: string, limite = 6): string[] {
  const t = plano(texto);
  if (t.length < 2) return [];
  const puesto = (a: string) => {
    const ciudad = ciudadDe(a);
    if (codigoDe(a).toLowerCase() === t) return 0;
    if (ciudad === t) return 1;
    if (ciudad.startsWith(t)) return 2;
    if (ciudad.split(/[\s-]+/).some((p) => p.startsWith(t))) return 3;
    return plano(a.split(",").slice(1).join(",")).startsWith(t) ? 4 : 9;
  };
  return lista.map((a) => [a, puesto(a)] as const).filter(([, p]) => p < 9).sort((x, y) => x[1] - y[1]).slice(0, limite).map(([a]) => a);
}

/** El aeropuerto que la persona quiso decir, si no hay duda. */
export function entender(lista: string[], texto: string): string {
  if (codigoDe(texto)) return codigoDe(texto);
  const t = plano(texto), opciones = buscarAeropuertos(lista, texto, 2);
  if (opciones.length === 1 || (opciones[0] && ciudadDe(opciones[0]) === t) || (opciones[0] && codigoDe(opciones[0]).toLowerCase() === t)) return codigoDe(opciones[0]);
  return !lista.length && /^[a-z]{3}$/.test(t) ? t.toUpperCase() : "";
}
