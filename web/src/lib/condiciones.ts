import { ALTA } from "./afiliados";
import type { Evento } from "./eventos-types";

/** Qué tan duro lo ponen el clima y la altura. No mide el recorrido: ninguna fuente da el desnivel. */
export function condiciones(e: Pick<Evento, "categoria" | "guia">): { nivel: string; porque: string } | null {
  const g = e.guia;
  if (!g) return null;
  const techo = e.categoria === "hyrox", motivos = [
    g.alt >= ALTA && "altura", !techo && g.max >= 28 && "calor", !techo && g.max <= 5 && "frío", !techo && g.lluvia >= 100 && "lluvia",
  ].filter((x): x is string => Boolean(x));
  const fuerte = g.alt >= 3000 || (!techo && g.max >= 33) || motivos.length > 1;
  const lista = motivos.length > 1 ? `${motivos.slice(0, -1).join(", ")} y ${motivos[motivos.length - 1]}` : motivos[0];
  return { nivel: fuerte ? "Exigentes" : motivos.length ? "Algo exigentes" : "Favorables", porque: lista ? `Por ${lista}` : "Sin calor fuerte ni altura" };
}
