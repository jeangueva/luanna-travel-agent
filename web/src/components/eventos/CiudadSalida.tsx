"use client";
import { useEffect, useState } from "react";
import { buscarAeropuertos } from "@/lib/aeropuertos";

let pedidos: Promise<string[]> | null = null;
export const cargarAeropuertos = () => (pedidos ??= fetch("/aeropuertos.json").then((r) => { if (!r.ok) throw new Error(); return r.json() as Promise<string[]>; }).catch(() => { pedidos = null; return []; }));

/**
 * Lista propia en vez de <datalist>: en el iPhone, sobre todo dentro de
 * Instagram o WhatsApp, la nativa puede bloquear el teclado.
 */
export function CiudadSalida({ valor, onCambio, error, etiqueta = "¿Desde dónde sales?" }: { valor: string; onCambio: (v: string) => void; error: string; etiqueta?: string }) {
  const [lista, setLista] = useState<string[]>([]);
  const [abierta, setAbierta] = useState(false);
  const [marcada, setMarcada] = useState(-1);
  useEffect(() => { void cargarAeropuertos().then(setLista); }, []);
  const opciones = abierta ? buscarAeropuertos(lista, valor) : [];
  function elegir(a: string) { onCambio(a); setAbierta(false); setMarcada(-1); }
  function tecla(e: React.KeyboardEvent) {
    if (!opciones.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setMarcada((marcada + (e.key === "ArrowDown" ? 1 : -1) + opciones.length) % opciones.length); }
    else if (e.key === "Enter" && marcada >= 0) { e.preventDefault(); elegir(opciones[marcada]); }
    else if (e.key === "Escape") setAbierta(false);
  }
  return (
    <div className="care-combo">
      <label className="care-field" htmlFor="origen">{etiqueta}</label>
      <input id="origen" type="text" role="combobox" inputMode="text" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
        value={valor} placeholder="Tu ciudad" aria-autocomplete="list" aria-expanded={opciones.length > 0} aria-controls="origen-lista" aria-activedescendant={marcada >= 0 && opciones[marcada] ? `origen-${marcada}` : undefined}
        aria-invalid={Boolean(error)} aria-describedby={error ? "origen-error" : undefined}
        onChange={(e) => { onCambio(e.target.value); setAbierta(true); setMarcada(-1); }} onFocus={() => setAbierta(true)} onBlur={() => setAbierta(false)} onKeyDown={tecla} />
      {opciones.length > 0 && (
        <ul id="origen-lista" role="listbox" aria-label="Ciudades">
          {opciones.map((a, i) => <li key={a} id={`origen-${i}`} role="option" aria-selected={i === marcada} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(a)}>{a}</li>)}
        </ul>
      )}
      {error && <p id="origen-error" className="care-error" role="alert">{error}</p>}
    </div>
  );
}
