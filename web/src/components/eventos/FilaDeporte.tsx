"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ETIQUETA_CATEGORIA, type Categoria } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { IconoDeporte } from "./IconoDeporte";
import type { EventoResumen } from "./TarjetaEvento";

/** Las próximas de un deporte, en una fila que se desliza. El título lleva a todas. */
export function FilaDeporte({ deporte: d, eventos }: { deporte: Categoria; eventos: EventoResumen[] }) {
  const fila = useRef<HTMLUListElement>(null);
  const [extremos, setExtremos] = useState({ inicio: true, fin: true });
  function medir() {
    const f = fila.current;
    if (f) setExtremos({ inicio: f.scrollLeft < 4, fin: f.scrollLeft + f.clientWidth > f.scrollWidth - 4 });
  }
  useEffect(() => {
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [eventos.length]);
  const mover = (lado: 1 | -1) => fila.current?.scrollBy({ left: lado * fila.current.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  return (
    <section className="care-row" aria-labelledby={`fila-${d}`}>
      <div className="care-row-head">
        <h2 id={`fila-${d}`}><a href={`/eventos/${d}`}>{ETIQUETA_CATEGORIA[d]} <span><ArrowRight size={18} aria-hidden="true" /></span></a></h2>
        {/* Ayuda para el ratón: con teclado o pantalla táctil la fila ya se recorre sola. */}
        {!(extremos.inicio && extremos.fin) && <div className="care-row-arrows" aria-hidden="true">
          <button type="button" tabIndex={-1} disabled={extremos.inicio} onClick={() => mover(-1)}><ChevronLeft size={20} /></button>
          <button type="button" tabIndex={-1} disabled={extremos.fin} onClick={() => mover(1)}><ChevronRight size={20} /></button>
        </div>}
      </div>
      <ul ref={fila} onScroll={medir}>
        {eventos.map((e) => (
          <li key={e.slug}>
            <a className="care-mini" href={`/eventos/${e.categoria}/${e.slug}`}>
              <span className="care-mini-cover" data-deporte={d}><IconoDeporte deporte={d} size={34} /><span>{rangoFechas(e.inicio, e.fin)}</span></span>
              <strong>{e.nombre}</strong>
              <span>{e.ciudad}, {e.pais}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
