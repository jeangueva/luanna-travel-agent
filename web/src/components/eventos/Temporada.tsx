"use client";
import { useEffect, useState } from "react";
import { Check, Columns3, Link2, X } from "lucide-react";
import { SITE_URL } from "@/lib/config";
import { falta, guardarTemporada, leerTemporada, limpiar } from "@/lib/temporada";
import { SuscribirTemporada } from "./AlCalendario";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

/** Las guardadas, por fecha. Con ?c=… se ve la temporada que alguien compartió. */
export function Temporada({ eventos }: { eventos: EventoResumen[] }) {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  const [ajena, setAjena] = useState(false);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const c = limpiar((new URLSearchParams(window.location.search).get("c") ?? "").split(",")), mias = leerTemporada();
    const otra = c.some((s) => !mias.includes(s));
    setAjena(otra); setSlugs(otra ? c : mias);
  }, []);
  if (!slugs) return <p className="care-helper" role="status">Cargando…</p>;

  const lista = eventos.filter((e) => slugs.includes(e.slug));
  function quitar(slug: string) { const n = slugs!.filter((s) => s !== slug); guardarTemporada(n); setSlugs(n); }
  function sumar() { const n = limpiar([...leerTemporada(), ...slugs!]); if (guardarTemporada(n)) { setSlugs(n); setAjena(false); window.history.replaceState({}, "", "/temporada"); } }
  async function compartir() {
    const url = `${SITE_URL}/temporada?c=${lista.map((e) => e.slug).join(",")}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Mi temporada", url });
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2500); }
    } catch { /* Cerró el menú de compartir. */ }
  }

  if (!lista.length) return <div className="care-panel care-empty"><h3>Aún no guardas carreras</h3><p>Toca Guardar en las que vas a correr y verás aquí cuánto falta.</p><a className="care-button" href="/">Ver competencias</a></div>;
  return (
    <div className="care-calendar">
      <ul className="care-event-list care-temporada">{lista.map((e) => (
        <li key={e.slug}><p className="care-falta">{falta(e.inicio)}</p><TarjetaEvento evento={e} />{!ajena && <button type="button" className="care-quitar" aria-label={`Quitar ${e.nombre}`} onClick={() => quitar(e.slug)}><X size={18} aria-hidden="true" /></button>}</li>
      ))}</ul>
      <div className="care-more">
        {ajena ? <button type="button" className="care-button" onClick={sumar}>Guardar en mi temporada</button>
          : <>{lista.length > 1 && <a className="care-button care-button-secondary" href={`/comparar?c=${lista.slice(0, 3).map((e) => e.slug).join(",")}`}><Columns3 size={18} aria-hidden="true" /> Comparar</a>}<SuscribirTemporada slugs={lista.map((e) => e.slug)} /><button type="button" className="care-button care-button-secondary" onClick={compartir}>{copiado ? <><Check size={18} aria-hidden="true" /> Enlace copiado</> : <><Link2 size={18} aria-hidden="true" /> Compartir</>}</button></>}
      </div>
      {!ajena && <p className="care-helper">Se guarda solo en este navegador. Para verla en otro equipo, ábrela con el enlace de Compartir.</p>}
    </div>
  );
}
