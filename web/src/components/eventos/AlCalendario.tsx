"use client";
import { CalendarPlus } from "lucide-react";
import { SITE_URL } from "@/lib/config";
import { contar } from "@/lib/clics";
import type { Evento } from "@/lib/eventos-types";
import { enlaceGoogle } from "@/lib/ics";
import { Panel } from "./Panel";

type ParaCalendario = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "url">;
const FUERA = <span className="sr-only"> (abre otra pestaña)</span>;

/** Pone una competencia en el calendario del celular o en Google Calendar. */
export function AlCalendario({ evento: e }: { evento: ParaCalendario }) {
  const ics = `/api/calendario?c=${e.slug}`;
  return (
    <Panel titulo="Añadir al calendario" className="care-button care-button-secondary" boton={<><CalendarPlus size={18} aria-hidden="true" /> Calendario</>}>
      {(cerrar) => (
        <div className="care-opciones-cal">
          <a className="care-button" href={enlaceGoogle(e)} target="_blank" rel="noopener noreferrer" onClick={() => { contar("calendario", e.slug); cerrar(); }} data-foco>Google Calendar{FUERA}</a>
          <a className="care-button care-button-secondary" href={ics} download={`${e.slug}.ics`} onClick={() => { contar("calendario", e.slug); cerrar(); }}>iPhone, Mac u Outlook</a>
        </div>
      )}
    </Panel>
  );
}

/** Mi temporada como calendario suscrito: si una fecha cambia, el calendario se actualiza solo. */
export function SuscribirTemporada({ slugs }: { slugs: string[] }) {
  const ruta = `${SITE_URL.replace(/^https?:\/\//, "")}/api/calendario?tipo=temporada&c=${slugs.join(",")}`;
  const webcal = `webcal://${ruta}`;
  return (
    <Panel titulo="Tu temporada en el calendario" className="care-button care-button-secondary" boton={<><CalendarPlus size={18} aria-hidden="true" /> Al calendario</>}>
      {(cerrar) => (
        <div className="care-opciones-cal">
          <p>Si una fecha cambia, tu calendario se actualiza solo. Si guardas otra carrera, suscríbete de nuevo.</p>
          <a className="care-button" href={webcal} onClick={() => { contar("calendario", "temporada"); cerrar(); }} data-foco>iPhone, Mac u Outlook</a>
          <a className="care-button care-button-secondary" href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noopener noreferrer" onClick={() => { contar("calendario", "temporada"); cerrar(); }}>Google Calendar{FUERA}</a>
        </div>
      )}
    </Panel>
  );
}
