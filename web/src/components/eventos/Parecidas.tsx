import type { Evento } from "@/lib/eventos-types";
import { TarjetaEvento } from "./TarjetaEvento";

export function Parecidas({ lista }: { lista: Evento[] }) {
  if (!lista.length) return null;
  return <section className="care-parecidas" aria-labelledby="parecidas"><h2 id="parecidas">Carreras parecidas</h2><ul className="care-event-list">{lista.map((e) => <li key={e.slug}><TarjetaEvento evento={e} /></li>)}</ul></section>;
}
