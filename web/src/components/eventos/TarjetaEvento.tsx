import { ArrowRight } from "lucide-react";
import { ETIQUETA_CATEGORIA, type Evento } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { IconoDeporte } from "./IconoDeporte";

export type EventoResumen = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "iso">;

export function TarjetaEvento({ evento: e }: { evento: EventoResumen }) {
  return (
    <a className="care-event" href={`/eventos/${e.categoria}/${e.slug}`}>
      <span className="care-icon-box"><IconoDeporte deporte={e.categoria} /><span className="sr-only">{ETIQUETA_CATEGORIA[e.categoria]}</span></span>
      <span className="care-event-text">
        <strong>{e.nombre}</strong>
        <span>{rangoFechas(e.inicio, e.fin)} · {e.ciudad}, {e.pais}</span>
      </span>
      <ArrowRight size={20} aria-hidden="true" />
    </a>
  );
}
