"use client";
import { useEffect, useState } from "react";
import { Backpack, Dumbbell, ImageIcon, Luggage } from "lucide-react";
import type { Evento } from "@/lib/eventos-types";
import { CompartirImagen } from "./CompartirImagen";
import { DiaADia } from "./DiaADia";
import { Equipaje } from "./Equipaje";
import type { Previa } from "@/lib/preparacion";
import { Preparacion } from "./Preparacion";
import { ParaElViaje } from "./ParaElViaje";
import { Ritmo } from "./Ritmo";

const PESTANAS = [["entreno", "Entreno", Dumbbell], ["equipaje", "Equipaje", Backpack], ["viaje", "Viaje", Luggage]] as const;
export type Momento = (typeof PESTANAS)[number][0];

/** Tres momentos, uno a la vez. Se abre en el que toca según cuánto falta. */
export function Preparar({ evento: e, hoy, previas, conClima, inicial, conPlan }: { evento: Evento; hoy: string; previas: Previa[]; /** `evento` ya trae el clima del pronóstico. */ conClima: boolean; inicial: Momento; conPlan: boolean }) {
  const [ver, setVer] = useState<Momento>(inicial);
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("ver"); if (PESTANAS.some(([id]) => id === q)) setVer(q as Momento); }, []);
  function cambiar(id: Momento) { setVer(id); window.history.replaceState({}, "", `?ver=${id}`); }
  function conFlechas(ev: React.KeyboardEvent) {
    const paso = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    const otra = PESTANAS[(PESTANAS.findIndex(([id]) => id === ver) + paso + 3) % 3][0];
    cambiar(otra); document.getElementById(`pestana-${otra}`)?.focus();
  }
  return (
    <div className="care-calendar care-preparar">
      <div className="care-big-tabs" role="tablist" aria-label="Prepara tu carrera" onKeyDown={conFlechas}>
        {PESTANAS.map(([id, nombre, Icono]) => <button key={id} type="button" role="tab" id={`pestana-${id}`} aria-controls="panel" aria-selected={ver === id} tabIndex={ver === id ? 0 : -1} onClick={() => cambiar(id)}><Icono size={20} aria-hidden="true" /> <span>{nombre}</span></button>)}
      </div>
      <div id="panel" role="tabpanel" aria-labelledby={`pestana-${ver}`}>
        {ver === "entreno" && <><Ritmo evento={e} /><div className="care-more">{conPlan && <a className="care-button" href={`/entrenar/${e.slug}`}><Dumbbell size={18} aria-hidden="true" /> Plan de entrenamiento</a>}<CompartirImagen opciones={[e]} tipo="cuenta" titulo="Cuenta que vas" boton={<><ImageIcon size={18} aria-hidden="true" /> Imagen para historias</>} /></div><Preparacion evento={e} previas={previas} /></>}
        {ver === "equipaje" && <Equipaje evento={e} real={conClima} />}
        {ver === "viaje" && <><DiaADia evento={e} hoy={hoy} /><ParaElViaje evento={e} /></>}
      </div>
    </div>
  );
}
