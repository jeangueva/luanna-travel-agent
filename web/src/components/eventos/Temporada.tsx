"use client";
import { useEffect, useState } from "react";
import { Columns3, Ellipsis, ImageIcon, MonitorSmartphone, X } from "lucide-react";
import { guardarHistorial, leerHistorial, type Corrida } from "@/lib/historial";
import { desvincular, esLlave, falta, guardarTemporada, leerTemporada, limpiar, llave, sincronizarTemporada, vincular } from "@/lib/temporada";
import { SuscribirTemporada } from "./AlCalendario";
import { VentanaAviso } from "./Avisame";
import { CompartirImagen } from "./CompartirImagen";
import { CompartirLista } from "./CompartirLista";
import { Corridas } from "./Corridas";
import { Medalla } from "./Medalla";
import { Panel } from "./Panel";
import { Presupuesto } from "./Presupuesto";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

/** Las guardadas, por fecha. Con ?c=… se ve la temporada que alguien compartió. */
export function Temporada({ eventos, hoy, conCorreo = false }: { eventos: EventoResumen[]; hoy: string; conCorreo?: boolean }) {
  const [unida, setUnida] = useState(false), [recien, setRecien] = useState(false), [porUnir, setPorUnir] = useState<string | null>(null);
  const [corridas, setCorridas] = useState<Corrida[]>([]), [verCorridas, setVerCorridas] = useState(false), [porCalificar, setPorCalificar] = useState<Corrida | null>(null);
  const [slugs, setSlugs] = useState<string[] | null>(null);
  const [ajena, setAjena] = useState(false);
  const [delCorreo, setDelCorreo] = useState("");
  useEffect(() => {
    // El enlace del correo trae la llave después de #. Se quita de la barra y se pregunta antes de unir:
    // el enlace podría ser de otra persona, que vería lo guardado aquí.
    const k = new URLSearchParams(window.location.hash.slice(1)).get("k");
    if (k) { if (esLlave(k) && k !== llave()) setPorUnir(k); window.history.replaceState({}, "", "/mis-carreras"); }
    // Desde el correo "¿Cómo te fue?": se pregunta por esa carrera aunque no esté guardada aquí.
    const corri = new URLSearchParams(window.location.search).get("corri");
    if (corri) { setDelCorreo(corri); window.history.replaceState({}, "", "/mis-carreras"); }
    const c = limpiar((new URLSearchParams(window.location.search).get("c") ?? "").split(",")), mias = leerTemporada();
    const otra = c.some((s) => !mias.includes(s));
    setAjena(otra); setSlugs(otra ? c : mias); setUnida(Boolean(llave())); setCorridas(leerHistorial());
    const traer = () => { if (llave()) void sincronizarTemporada().then((l) => { setUnida(Boolean(llave())); if (l && !otra) setSlugs(l); else if (!llave()) setRecien(false); }); };
    traer();
    const alVolver = () => { if (document.visibilityState === "visible") traer(); };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, []);
  if (!slugs) return <p className="care-helper" role="status">Cargando…</p>;

  const lista = eventos.filter((e) => slugs.includes(e.slug) && e.fin >= hoy);
  // Al pasar una carrera guardada se pregunta una sola vez, y de a una.
  const pendientes = ajena ? [] : eventos.filter((e) => e.fin < hoy && (slugs.includes(e.slug) || e.slug === delCorreo) && !corridas.some((c) => c.slug === e.slug));
  const pregunta = pendientes.find((e) => e.slug === delCorreo) ?? pendientes[0];
  function corri(e: EventoResumen) { const n = [...corridas, e]; if (guardarHistorial(n)) { setCorridas(leerHistorial()); setPorCalificar(e); } }
  function olvidar(slug: string) { guardarHistorial(corridas.filter((c) => c.slug !== slug)); quitar(slug); setCorridas(leerHistorial()); if (corridas.length < 2) setVerCorridas(false); }
  function quitar(slug: string) { if (slug === delCorreo) setDelCorreo(""); const n = slugs!.filter((s) => s !== slug); guardarTemporada(n); setSlugs(n); }
  function sumar() { const n = limpiar([...leerTemporada(), ...slugs!]); if (guardarTemporada(n)) { setSlugs(n); setAjena(false); window.history.replaceState({}, "", "/mis-carreras"); } }

  const enviarme = conCorreo && !unida && !ajena && <VentanaAviso url="/api/temporada" boton="Ver en otro equipo" icono={<MonitorSmartphone size={18} aria-hidden="true" />} titulo="Mis carreras en todos tus equipos" tituloListo="Revisa tu correo" enviarTexto="Enviarme el enlace" cuerpo={() => ({ slugs: leerTemporada() })}
    explicacion={<p>Te enviamos un enlace. Ábrelo en cada celular o computadora, también en este, y verás la misma lista en todos. Sin contraseña.</p>}
    listo={(correo) => <><p>Enviamos el enlace a <strong>{correo}</strong>.</p><p className="care-helper">Puede tardar unos minutos. Si no lo ves, mira en no deseados.</p></>} />;
  const estado = unida && !ajena && <p className="care-helper" role="status">{recien ? "Listo: este equipo ya comparte tus carreras. " : "Se comparte con tus otros equipos. "}<button type="button" className="care-link" onClick={() => { desvincular(); setUnida(false); }}>Dejar de compartir en este</button></p>;

  if (porUnir) return <div className="care-panel care-empty">
    <h2>¿Unir este equipo a la lista del enlace?</h2>
    <p>Hazlo solo si pediste el enlace con tu correo. Las carreras de este equipo se suman a esa lista, y quien tenga el enlace puede verlas y cambiarlas.{unida && " Este equipo dejará de compartir la lista que tiene ahora."}</p>
    <button type="button" className="care-button" onClick={() => {
      if (vincular(porUnir)) { setAjena(false); setSlugs(leerTemporada()); setUnida(true); void sincronizarTemporada().then((l) => { setUnida(Boolean(llave())); if (l) { setSlugs(l); setRecien(true); } }); }
      setPorUnir(null);
    }}>Unir este equipo</button>
    <button type="button" className="care-button care-button-secondary" onClick={() => setPorUnir(null)}>No unir</button>
  </div>;
  const arriba = <>
    {pregunta ? <div className="care-pregunta" role="group" aria-label={`¿Corriste ${pregunta.nombre}?`}><p>¿Corriste <strong>{pregunta.nombre}</strong>?</p><div><button type="button" className="care-button" onClick={() => corri(pregunta)}>Sí</button><button type="button" className="care-button care-button-secondary" onClick={() => quitar(pregunta.slug)}>No</button></div></div>
      : porCalificar && <div className="care-pregunta care-logro" role="status"><Medalla deporte={porCalificar.categoria} iso={porCalificar.iso} alto={132} /><p><strong>¡Felicitaciones!</strong> Tu medalla de {porCalificar.nombre} ya está en tus corridas.</p><div><CompartirImagen opciones={[porCalificar]} tipo="medalla" titulo="Tu medalla" className="care-button" boton="Compartir medalla" /><a className="care-button care-button-secondary" href={`/eventos/${porCalificar.categoria}/${porCalificar.slug}#notas`}>Calificar</a></div></div>}
    {corridas.length > 0 && !ajena && <div className="care-elegir care-temporada-ver" role="group" aria-label="Qué ver">{([["Próximas", false], ["Corridas", true]] as const).map(([t, v]) => <button key={t} type="button" aria-pressed={verCorridas === v} onClick={() => setVerCorridas(v)}>{t}</button>)}</div>}
  </>;
  if (verCorridas) return <div className="care-calendar">{arriba}<Corridas lista={corridas} hoy={hoy} conImagen={eventos.map((e) => e.slug)} onQuitar={olvidar} /></div>;
  if (!lista.length && (pregunta || corridas.length)) return <div className="care-calendar">{arriba}<div className="care-panel care-empty"><h3>¿Cuál sigue?</h3><a className="care-button" href="/">Ver competencias</a>{enviarme}{estado}</div></div>;
  if (!lista.length) return <div className="care-panel care-empty"><h3>Aún no guardas carreras</h3><p>Toca Guardar en las que vas a correr y verás aquí cuánto falta.</p><a className="care-button" href="/">Ver competencias</a>{enviarme}{estado}</div>;
  return (
    <div className="care-calendar">
      {arriba}
      <ul className="care-event-list care-temporada">{lista.map((e) => (
        <li key={e.slug}><p className="care-falta">{falta(e.inicio)}</p><TarjetaEvento evento={e} />{!ajena && <button type="button" className="care-quitar" aria-label={`Quitar ${e.nombre}`} onClick={() => quitar(e.slug)}><X size={18} aria-hidden="true" /></button>}</li>
      ))}</ul>
      <div className="care-more">
        {ajena ? <button type="button" className="care-button" onClick={sumar}>Guardar en Mis carreras</button>
          : <><Presupuesto lista={lista} />{lista.length > 1 && <a className="care-button care-button-secondary" href={`/comparar?c=${lista.slice(0, 3).map((e) => e.slug).join(",")}`}><Columns3 size={18} aria-hidden="true" /> Comparar</a>}<Panel titulo="Más opciones" className="care-button care-button-secondary" boton={<><Ellipsis size={18} aria-hidden="true" /> Más</>}>{() => <div className="care-opciones-cal"><CompartirImagen opciones={lista} tipo="cuenta" titulo="Cuenta que vas" boton={<><ImageIcon size={18} aria-hidden="true" /> Imagen para historias</>} /><SuscribirTemporada slugs={lista.map((e) => e.slug)} /><CompartirLista lista={lista} />{enviarme}</div>}</Panel></>}
      </div>
      {estado || (!ajena && <p className="care-helper">Se guarda solo en este navegador.</p>)}
    </div>
  );
}
