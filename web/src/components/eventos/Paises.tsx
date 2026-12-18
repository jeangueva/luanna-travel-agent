"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const ISO_LATAM = new Set(["AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"]);
export interface Pais { nombre: string; iso: string; n: number }

/** Una sola fila de botones, como los deportes. Se puede marcar más de uno. */
export function Paises({ paises, elegidos, onCambio }: { paises: Pais[]; elegidos: string[]; onCambio: (p: string[]) => void }) {
  const fila = useRef<HTMLDivElement>(null);
  const [extremos, setExtremos] = useState({ inicio: true, fin: true });
  // Latinoamérica primero y, dentro de cada grupo, los que tienen más competencias.
  const orden = [...paises].sort((a, b) => Number(ISO_LATAM.has(b.iso)) - Number(ISO_LATAM.has(a.iso)) || b.n - a.n || a.nombre.localeCompare(b.nombre, "es"));

  function medir() {
    const f = fila.current;
    if (f) setExtremos({ inicio: f.scrollLeft < 4, fin: f.scrollLeft + f.clientWidth > f.scrollWidth - 4 });
  }
  useEffect(() => {
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [paises.length]);
  const mover = (lado: 1 | -1) => fila.current?.scrollBy({ left: lado * fila.current.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  // Las flechas son una ayuda para el ratón: con teclado o pantalla táctil la fila ya se recorre sola.
  return (
    <div className="care-countries" data-inicio={extremos.inicio} data-fin={extremos.fin}>
      <div className="care-sports care-country-row" ref={fila} onScroll={medir} role="group" aria-label="Países, puedes elegir varios">
        <button type="button" aria-pressed={!elegidos.length} onClick={() => onCambio([])}>Todos los países</button>
        {orden.map((p) => {
          const si = elegidos.includes(p.nombre);
          return <button key={p.iso} type="button" aria-pressed={si} onClick={() => onCambio(si ? elegidos.filter((x) => x !== p.nombre) : [...elegidos, p.nombre])}>{p.nombre}</button>;
        })}
      </div>
      {!extremos.inicio && <button type="button" className="care-country-arrow" data-lado="izq" tabIndex={-1} aria-hidden="true" onClick={() => mover(-1)}><ChevronLeft size={20} /></button>}
      {!extremos.fin && <button type="button" className="care-country-arrow" data-lado="der" tabIndex={-1} aria-hidden="true" onClick={() => mover(1)}><ChevronRight size={20} /></button>}
    </div>
  );
}
