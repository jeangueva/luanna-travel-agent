"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

const ISO_LATAM = new Set(["AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"]);
const A_LA_VISTA = 6;
export interface Pais { nombre: string; iso: string; n: number }

/** Una fila: los países elegidos y los más buscados. El resto, en un panel que no empuja la página. */
export function Paises({ paises, elegidos, onCambio }: { paises: Pais[]; elegidos: string[]; onCambio: (p: string[]) => void }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const latam = paises.filter((p) => ISO_LATAM.has(p.iso)), resto = paises.filter((p) => !ISO_LATAM.has(p.iso));
  const primeros = [...latam].sort((a, b) => b.n - a.n).slice(0, A_LA_VISTA).map((p) => p.nombre);
  const fila = [...primeros, ...elegidos.filter((p) => !primeros.includes(p))];
  const alternar = (p: string) => onCambio(elegidos.includes(p) ? elegidos.filter((x) => x !== p) : [...elegidos, p]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { setAbierto(false); boton.current?.focus(); } };
    document.addEventListener("pointerdown", fuera); document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);

  const grupo = (titulo: string, lista: Pais[]) => lista.length > 0 && (
    <fieldset>
      <legend>{titulo}</legend>
      <div className="care-country-grid">{lista.map((p) => (
        <label key={p.iso}><input type="checkbox" checked={elegidos.includes(p.nombre)} onChange={() => alternar(p.nombre)} /><span>{p.nombre}</span><small>{p.n}</small></label>
      ))}</div>
    </fieldset>
  );

  return (
    <div className="care-countries" ref={caja}>
      <div className="care-country-row" role="group" aria-label="Países">
        {fila.map((p) => <button key={p} type="button" aria-pressed={elegidos.includes(p)} onClick={() => alternar(p)}>{elegidos.includes(p) && <Check size={16} aria-hidden="true" />}{p}</button>)}
      </div>
      <button ref={boton} type="button" className="care-country-more" aria-expanded={abierto} aria-controls="todos-los-paises" onClick={() => setAbierto(!abierto)}>{paises.length} países <ChevronDown size={18} aria-hidden="true" /></button>
      {abierto && (
        <div id="todos-los-paises" className="care-country-panel" role="dialog" aria-label="Elegir países">
          <div className="care-country-scroll">{grupo("Latinoamérica", latam)}{grupo("Resto del mundo", resto)}</div>
          <div className="care-country-end">
            <button type="button" className="care-text-link" disabled={!elegidos.length} onClick={() => onCambio([])}><X size={16} aria-hidden="true" /> Limpiar</button>
            <button type="button" className="care-button" onClick={() => { setAbierto(false); boton.current?.focus(); }}>Listo</button>
          </div>
        </div>
      )}
    </div>
  );
}
