"use client";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { Evento } from "@/lib/eventos-types";
import { aFechaLocal, rangoFechas } from "@/lib/fechas";
import { diaADia, leerFechas, sugeridas } from "@/lib/viaje";

const SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const cuando = (a: string, b: string) => `${a === b ? `${SEMANA[aFechaLocal(a).getDay()]} ` : ""}${rangoFechas(a, b).replace(/ \d{4}/g, "")}`;

/** El viaje de principio a fin, con las fechas que elegiste para hotel y vuelo; si no, las que sugerimos. */
export function DiaADia({ evento: e, hoy }: { evento: Evento; hoy: string }) {
  const [fechas, setFechas] = useState(() => sugeridas(e, hoy)), [propias, setPropias] = useState(false);
  useEffect(() => { const f = leerFechas(e, hoy); if (f) { setFechas(f); setPropias(true); } }, [e, hoy]);
  // Lejos de la carrera (o ya empezada), un plan con esas fechas no diría nada útil.
  if (fechas.llegada > e.inicio || fechas.regreso < e.inicio) return null;
  return (
    <section aria-labelledby="dia-a-dia">
      <h2 id="dia-a-dia">Tu viaje, día a día</h2>
      <ol className="care-dias">{diaADia(e, fechas).map((d) => <li key={d.desde} data-carrera={d.carrera}><span>{cuando(d.desde, d.hasta)}</span><div><strong>{d.titulo}</strong><p>{d.texto}</p></div></li>)}</ol>
      <div className="care-more"><a className="care-button care-button-secondary" href={`/eventos/${e.categoria}/${e.slug}`}><CalendarDays size={18} aria-hidden="true" /> {propias ? "Cambiar fechas" : "Elegir hotel y vuelo"}</a></div>
      <p className="care-helper">{propias ? "Con las fechas que elegiste." : "Con las fechas que sugerimos. Si las cambias al buscar hotel o vuelo, el plan se ajusta."}</p>
    </section>
  );
}
