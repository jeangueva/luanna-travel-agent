"use client";
import { Medal, X } from "lucide-react";
import { cifras, type Corrida } from "@/lib/historial";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";

const n = (x: number, uno: string, varios: string) => <div><strong>{x}</strong><span>{x === 1 ? uno : varios}</span></div>;
export function Corridas({ lista, onQuitar }: { lista: Corrida[]; onQuitar: (slug: string) => void }) {
  const c = cifras(lista);
  return (
    <>
      <div className="care-cifras">{n(c.carreras, "carrera", "carreras")}{n(c.paises, "país", "países")}{n(c.deportes, "deporte", "deportes")}</div>
      <ul className="care-filas care-medallas">{lista.map((x) => (
        <li key={x.slug}><div><Medal size={24} aria-hidden="true" /><span><strong>{x.nombre}</strong><small>{ETIQUETA_CATEGORIA[x.categoria]} · {rangoFechas(x.inicio, x.fin)} · {x.ciudad}, {x.pais}</small></span><button type="button" className="care-icono" aria-label={`Quitar ${x.nombre} de tus corridas`} onClick={() => onQuitar(x.slug)}><X size={18} aria-hidden="true" /></button></div></li>
      ))}</ul>
      <p className="care-helper">Tus carreras corridas se guardan solo en este navegador.</p>
    </>
  );
}
