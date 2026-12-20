"use client";
import { ChevronDown } from "lucide-react";
import { Opcion, Panel } from "./Panel";

export interface Pais { nombre: string; iso: string; n: number }

/** Países de la A a la Z, como llegan. Se puede marcar más de uno, así que el panel no se cierra solo. */
export function Paises({ paises, elegidos, total, onCambio }: { paises: Pais[]; elegidos: string[]; total: number; onCambio: (p: string[]) => void }) {
  const resumen = elegidos.length > 1 ? `${elegidos.length} países` : elegidos[0] ?? "Países";
  return (
    <Panel
      titulo="Países" className="care-select" marcado={elegidos.length > 0}
      boton={<><span>{elegidos.length === 1 && <span className="sr-only">País: </span>}{resumen}</span><ChevronDown size={20} aria-hidden="true" /></>}
      pie={(cerrar) => <button type="button" className="care-button" onClick={cerrar}>{total === 1 ? "Ver 1 competencia" : `Ver ${total} competencias`}</button>}
    >
      {() => (
        <div className="care-options">
          <Opcion ancha elegida={!elegidos.length} onClick={() => onCambio([])}>Todos los países</Opcion>
          {paises.map((p) => {
            const si = elegidos.includes(p.nombre);
            return <Opcion key={p.iso} elegida={si} onClick={() => onCambio(si ? elegidos.filter((x) => x !== p.nombre) : [...elegidos, p.nombre])}>{p.nombre}</Opcion>;
          })}
        </div>
      )}
    </Panel>
  );
}
