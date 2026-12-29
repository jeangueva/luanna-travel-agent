"use client";
import { useEffect, useState } from "react";
import { Check, Columns3, Link2, MonitorSmartphone, X } from "lucide-react";
import { SITE_URL } from "@/lib/config";
import { desvincular, esLlave, falta, guardarTemporada, leerTemporada, limpiar, llave, sincronizarTemporada, vincular } from "@/lib/temporada";
import { SuscribirTemporada } from "./AlCalendario";
import { VentanaAviso } from "./Avisame";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

/** Las guardadas, por fecha. Con ?c=… se ve la temporada que alguien compartió. */
export function Temporada({ eventos, conCorreo = false }: { eventos: EventoResumen[]; conCorreo?: boolean }) {
  const [unida, setUnida] = useState(false), [recien, setRecien] = useState(false), [porUnir, setPorUnir] = useState<string | null>(null);
  const [slugs, setSlugs] = useState<string[] | null>(null);
  const [ajena, setAjena] = useState(false);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    // El enlace del correo trae la llave después de #. Se quita de la barra y se pregunta antes de unir:
    // el enlace podría ser de otra persona, que vería lo guardado aquí.
    const k = new URLSearchParams(window.location.hash.slice(1)).get("k");
    if (k) { if (esLlave(k) && k !== llave()) setPorUnir(k); window.history.replaceState({}, "", "/temporada"); }
    const c = limpiar((new URLSearchParams(window.location.search).get("c") ?? "").split(",")), mias = leerTemporada();
    const otra = c.some((s) => !mias.includes(s));
    setAjena(otra); setSlugs(otra ? c : mias); setUnida(Boolean(llave()));
    const traer = () => { if (llave()) void sincronizarTemporada().then((l) => { setUnida(Boolean(llave())); if (l && !otra) setSlugs(l); else if (!llave()) setRecien(false); }); };
    traer();
    const alVolver = () => { if (document.visibilityState === "visible") traer(); };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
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

  const enviarme = conCorreo && !unida && !ajena && <VentanaAviso url="/api/temporada" boton="Ver en otro equipo" icono={<MonitorSmartphone size={18} aria-hidden="true" />} titulo="Mi temporada en todos tus equipos" tituloListo="Revisa tu correo" enviarTexto="Enviarme el enlace" cuerpo={() => ({ slugs: leerTemporada() })}
    explicacion={<p>Te enviamos un enlace. Ábrelo en cada celular o computadora, también en este, y verás la misma lista en todos. Sin contraseña.</p>}
    listo={(correo) => <><p>Enviamos el enlace a <strong>{correo}</strong>.</p><p className="care-helper">Puede tardar unos minutos. Si no lo ves, mira en no deseados.</p></>} />;
  const estado = unida && !ajena && <p className="care-helper" role="status">{recien ? "Listo: este equipo ya comparte tu temporada. " : "Se comparte con tus otros equipos. "}<button type="button" className="care-link" onClick={() => { desvincular(); setUnida(false); }}>Dejar de compartir en este</button></p>;

  if (porUnir) return <div className="care-panel care-empty">
    <h2>¿Unir este equipo a la temporada del enlace?</h2>
    <p>Hazlo solo si pediste el enlace con tu correo. Las carreras de este equipo se suman a esa lista, y quien tenga el enlace puede verlas y cambiarlas.{unida && " Este equipo dejará de compartir la temporada que tiene ahora."}</p>
    <button type="button" className="care-button" onClick={() => {
      if (vincular(porUnir)) { setAjena(false); setSlugs(leerTemporada()); setUnida(true); void sincronizarTemporada().then((l) => { setUnida(Boolean(llave())); if (l) { setSlugs(l); setRecien(true); } }); }
      setPorUnir(null);
    }}>Unir este equipo</button>
    <button type="button" className="care-button care-button-secondary" onClick={() => setPorUnir(null)}>No unir</button>
  </div>;
  if (!lista.length) return <div className="care-panel care-empty"><h3>Aún no guardas carreras</h3><p>Toca Guardar en las que vas a correr y verás aquí cuánto falta.</p><a className="care-button" href="/">Ver competencias</a>{enviarme}{estado}</div>;
  return (
    <div className="care-calendar">
      <ul className="care-event-list care-temporada">{lista.map((e) => (
        <li key={e.slug}><p className="care-falta">{falta(e.inicio)}</p><TarjetaEvento evento={e} />{!ajena && <button type="button" className="care-quitar" aria-label={`Quitar ${e.nombre}`} onClick={() => quitar(e.slug)}><X size={18} aria-hidden="true" /></button>}</li>
      ))}</ul>
      <div className="care-more">
        {ajena ? <button type="button" className="care-button" onClick={sumar}>Guardar en mi temporada</button>
          : <>{lista.length > 1 && <a className="care-button care-button-secondary" href={`/comparar?c=${lista.slice(0, 3).map((e) => e.slug).join(",")}`}><Columns3 size={18} aria-hidden="true" /> Comparar</a>}<SuscribirTemporada slugs={lista.map((e) => e.slug)} /><button type="button" className="care-button care-button-secondary" onClick={compartir}>{copiado ? <><Check size={18} aria-hidden="true" /> Enlace copiado</> : <><Link2 size={18} aria-hidden="true" /> Compartir</>}</button>{enviarme}</>}
      </div>
      {estado || (!ajena && <p className="care-helper">Se guarda solo en este navegador.</p>)}
    </div>
  );
}
