"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Escena, Titular } from "@/components/care/Escena";
import { leerClub } from "@/lib/club";
import { falta, guardarTemporada, leerTemporada } from "@/lib/temporada";
import { SuscribirTemporada } from "./AlCalendario";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

/** Las carreras de un club. Cada persona guarda las suyas; la lista vive en el enlace. */
export function Club({ eventos }: { eventos: EventoResumen[] }) {
  const [club, setClub] = useState<{ nombre: string; slugs: string[] } | null>(null), [mias, setMias] = useState<string[]>([]), [error, setError] = useState(false);
  useEffect(() => { setClub(leerClub(window.location.search)); setMias(leerTemporada()); }, []);
  const lista = club ? eventos.filter((e) => club.slugs.includes(e.slug)) : [], faltan = lista.filter((e) => !mias.includes(e.slug));
  function guardar(slugs: string[]) { const ok = guardarTemporada(slugs); setError(!ok); if (ok) setMias(leerTemporada()); }
  return (
    <>
      <Titular>{club?.nombre || "Nuestras carreras"}</Titular>
      <p className="care-event-meta">{!club ? "Cargando…" : !lista.length ? "Las carreras de este enlace ya pasaron." : `${lista.length === 1 ? "1 carrera" : `${lista.length} carreras`}. Guarda las que vas a correr.`}</p>
      <Escena><div className="care-calendar">
        {lista.length > 0 && <>
          <ul className="care-event-list care-temporada care-club">{lista.map((e) => {
            const esta = mias.includes(e.slug);
            return <li key={e.slug}><p className="care-falta">{falta(e.inicio)}</p><TarjetaEvento evento={e} /><button type="button" className="care-club-guardar" aria-pressed={esta} aria-label={`${esta ? "Quitar" : "Guardar"} ${e.nombre}`} onClick={() => guardar(esta ? leerTemporada().filter((s) => s !== e.slug) : [...leerTemporada(), e.slug])}>{esta ? <><BookmarkCheck size={18} aria-hidden="true" /> Guardada</> : <><Bookmark size={18} aria-hidden="true" /> Guardar</>}</button></li>;
          })}</ul>
          <div className="care-more">{faltan.length > 1 && <button type="button" className="care-button" onClick={() => guardar([...leerTemporada(), ...faltan.map((e) => e.slug)])}>Guardar todas</button>}{faltan.length < lista.length && <a className="care-button care-button-secondary" href="/mis-carreras">Ver Mis carreras</a>}<SuscribirTemporada slugs={lista.map((e) => e.slug)} /></div>
          {error && <p className="care-error" role="alert">Tu navegador no permite guardar.</p>}
        </>}
        {club && !lista.length && <div className="care-panel care-empty"><h3>¿Cuál sigue?</h3><a className="care-button" href="/">Ver competencias</a></div>}
      </div></Escena>
    </>
  );
}
