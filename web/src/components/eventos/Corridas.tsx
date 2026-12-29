"use client";
import { X } from "lucide-react";
import { cifras, type Corrida } from "@/lib/historial";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { CompartirImagen } from "./CompartirImagen";
import { Medalla } from "./Medalla";
import { TuAnio } from "./TuAnio";

const n = (x: number, uno: string, varios: string) => <div><strong>{x}</strong><span>{x === 1 ? uno : varios}</span></div>;
export function Corridas({ lista, hoy, conImagen, onQuitar }: { hoy: string; lista: Corrida[]; /** Las que siguen en el calendario: de las demás ya no se puede crear la imagen. */ conImagen: string[]; onQuitar: (slug: string) => void }) {
  const c = cifras(lista);
  return (
    <>
      <div className="care-cifras">{n(c.carreras, "carrera", "carreras")}{n(c.paises, "país", "países")}{n(c.deportes, "deporte", "deportes")}</div>
      <TuAnio lista={lista} hoy={hoy} />
      <ul className="care-filas care-medallas">{lista.map((x) => {
        const fila = <><Medalla deporte={x.categoria} iso={x.iso} /><span><strong>{x.nombre}</strong><small>{ETIQUETA_CATEGORIA[x.categoria]} · {rangoFechas(x.inicio, x.fin)} · {x.ciudad}, {x.pais}</small></span></>;
        return <li key={x.slug}><div>{conImagen.includes(x.slug) ? <CompartirImagen opciones={[x]} tipo="medalla" titulo="Tu medalla" className="care-medalla-fila" boton={fila} /> : <div className="care-medalla-fila">{fila}</div>}<button type="button" className="care-icono" aria-label={`Quitar ${x.nombre} de tus corridas`} onClick={() => onQuitar(x.slug)}><X size={18} aria-hidden="true" /></button></div></li>;
      })}</ul>
      <p className="care-helper">Toca una medalla para compartirla. Se guardan solo en este navegador.</p>
    </>
  );
}
