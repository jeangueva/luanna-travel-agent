"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Hotel, Link2, MessageCircle, Plane, Users, Wallet } from "lucide-react";
import { urlHoteles, urlStay22, urlVuelos } from "@/lib/afiliados";
import { codigoDe, entender } from "@/lib/aeropuertos";
import { SITE_URL, STAY22_AID, TP_MARKER } from "@/lib/config";
import { contar, ficha } from "@/lib/clics";
import type { Evento } from "@/lib/eventos-types";
import { rangoFechas, sumarDias } from "@/lib/fechas";
import { fechasValen, guardarFechas, leerFechas, sugeridas } from "@/lib/viaje";
import { costoPorPersona } from "@/lib/hotel";
import type { Vuelos } from "@/lib/precios";
import { AvisameVuelo } from "./Avisame";
import { CiudadSalida, cargarAeropuertos } from "./CiudadSalida";
import { Personas } from "./Personas";

const FUERA = <span className="sr-only"> (abre otra pestaña)</span>;
const ORIGEN_GUARDADO = "luanna-origen";
const PESTANAS = [["hoteles", "Hoteles", Hotel], ["vuelos", "Vuelos", Plane]] as const;
const SIN_VUELOS: Vuelos = { desde: null, vuelos: [] };
const dolares = (n: number) => `US$\u00a0${n.toLocaleString("es-PE")}`;
const sinAnio = (a: string, b: string) => (a.slice(0, 4) === b.slice(0, 4) ? rangoFechas(a, b).replace(/ \d{4}$/, "") : rangoFechas(a, b));
const escalas = (n: number) => (n === 0 ? "Directo" : n === 1 ? "1 escala" : `${n} escalas`);
type Pestana = (typeof PESTANAS)[number][0];

/** Dos pestañas. Las fechas están encima porque valen para ambas. */
export function PlanViaje({ evento: e, hoy, conPrecios = false, conAvisos = false }: { evento: Evento; hoy: string; conPrecios?: boolean; conAvisos?: boolean }) {
  const sugerida = sugeridas(e, hoy);
  const [pestana, setPestana] = useState<Pestana>("hoteles");
  const [llegada, setLlegada] = useState(sugerida.llegada);
  const [salida, setSalida] = useState(sugerida.regreso);
  const [personas, setPersonas] = useState(1);
  const [origen, setOrigen] = useState("");
  const [error, setError] = useState("");
  const [deGrupo, setDeGrupo] = useState(false), [copiado, setCopiado] = useState(false);
  const [{ desde, vuelos }, setVuelos] = useState<Vuelos>(SIN_VUELOS);
  const fechasBien = Boolean(llegada && salida && salida > llegada);
  const pestanas = PESTANAS.filter(([id]) => id === "hoteles" || e.aeropuerto);

  useEffect(() => { try { setOrigen(localStorage.getItem(ORIGEN_GUARDADO) ?? ""); } catch { /* Sin almacenamiento, se escribe de nuevo. */ } }, []);

  // Quien abre un enlace compartido ve las mismas fechas que le mandaron.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), a = q.get("llegada") ?? "", b = q.get("regreso") ?? "", n = Number(q.get("personas"));
    const mias = leerFechas(e, hoy);
    if (fechasValen(e, { llegada: a, regreso: b }, hoy)) { setLlegada(a); setSalida(b); setDeGrupo(true); }
    // Si no, las que ya habías elegido: son las mismas de "Tu viaje, día a día".
    else if (mias) { setLlegada(mias.llegada); setSalida(mias.regreso); }
    if (q.get("ver") === "vuelos" && e.aeropuerto) setPestana("vuelos");
    if (Number.isInteger(n) && n >= 1 && n <= 6) setPersonas(n);
  }, [e, hoy]);
  function cambiarFechas(a: string, b: string) { setLlegada(a); setSalida(b); const f = { llegada: a, regreso: b }; if (fechasValen(e, f, hoy)) guardarFechas(e.slug, f); }

  const codigo = codigoDe(origen), destino = e.aeropuerto?.codigo;
  useEffect(() => {
    setVuelos(SIN_VUELOS);
    if (!conPrecios || !codigo || !destino || codigo === destino || !fechasBien) return;
    const corte = new AbortController();
    const t = setTimeout(() => {
      ficha().then((f) => fetch(`/api/precio?${new URLSearchParams({ slug: e.slug, origen: codigo, ida: llegada, vuelta: salida })}`, { signal: corte.signal, headers: { "X-Ficha": f } }))
        .then((r) => (r.ok ? r.json() : null)).then((d) => setVuelos(d?.vuelos ? d : SIN_VUELOS)).catch(() => { /* Sin precio se busca igual. */ });
    }, 350);
    return () => { clearTimeout(t); corte.abort(); };
  }, [conPrecios, codigo, destino, e.slug, llegada, salida, fechasBien]);

  const enlaceGrupo = `${SITE_URL}/eventos/${e.categoria}/${e.slug}?${new URLSearchParams({ llegada, regreso: salida, personas: String(personas) })}`;
  async function copiar() {
    try { await navigator.clipboard.writeText(enlaceGrupo); setCopiado(true); setTimeout(() => setCopiado(false), 2500); contar("compartir", e.slug); } catch { /* Queda WhatsApp. */ }
  }
  const compartir = `https://wa.me/?text=${encodeURIComponent(`¿Vamos a ${e.nombre}? ${rangoFechas(e.inicio, e.fin)}, ${e.ciudad}.\nHoteles y vuelos, ${rangoFechas(llegada || e.inicio, salida || e.fin)}:\n${enlaceGrupo}`)}`;

  // Lo que pasa dentro del mapa es de Stay22; desde fuera solo se sabe que alguien lo tocó.
  useEffect(() => {
    const alSalir = () => { if (document.activeElement?.tagName === "IFRAME") contar("mapa", e.slug); };
    window.addEventListener("blur", alSalir);
    return () => window.removeEventListener("blur", alSalir);
  }, [e.slug]);

  function conFlechas(ev: React.KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight"].includes(ev.key) || pestanas.length < 2) return;
    const otra = pestana === "hoteles" ? "vuelos" : "hoteles";
    setPestana(otra);
    document.getElementById(`pestana-${otra}`)?.focus();
  }
  async function buscarVuelos(ev: React.FormEvent) {
    ev.preventDefault();
    const codigo = entender(await cargarAeropuertos(), origen);
    if (!codigo) { setError("Elige tu ciudad de la lista."); return; }
    if (codigo === e.aeropuerto!.codigo) { setError("Ya estás en la ciudad de la competencia."); return; }
    setError("");
    try { localStorage.setItem(ORIGEN_GUARDADO, origen); } catch { /* Solo es una comodidad. */ }
    contar("vuelos", e.slug);
    const url = urlVuelos({ marker: TP_MARKER, origen: codigo, destino: e.aeropuerto!.codigo, ida: llegada, vuelta: salida, adultos: personas });
    const pestana = window.open(url, "_blank");
    // Algunos navegadores dentro de apps no abren pestañas: ahí se sigue en la misma.
    if (pestana) pestana.opener = null; else window.location.assign(url);
  }

  return (
    <>
      {deGrupo && <p className="care-grupo"><Users size={18} aria-hidden="true" /> Estas son las fechas de tu grupo.</p>}
      <div className="care-trip">
        <label className="care-field">Llegada<input type="date" value={llegada} min={hoy} onChange={(x) => { const a = x.target.value; cambiarFechas(a, a && salida <= a ? sumarDias(a, 1) : salida); }} /></label>
        <label className="care-field">Regreso<input type="date" value={salida} min={llegada} onChange={(x) => cambiarFechas(llegada, x.target.value)} /></label>
        <Personas valor={personas} onCambio={setPersonas} />
      </div>

      <div className="care-big-tabs" role="tablist" aria-label="Tu viaje" onKeyDown={conFlechas}>
        {pestanas.map(([id, nombre, Icono]) => (
          <button key={id} type="button" role="tab" id={`pestana-${id}`} aria-controls={`panel-${id}`} aria-selected={pestana === id} tabIndex={pestana === id ? 0 : -1} onClick={() => setPestana(id)}>
            <Icono size={20} aria-hidden="true" /> <span>{nombre}{id === "vuelos" && desde && <small>Desde US$ {desde.toLocaleString("es-PE")}</small>}</span>
          </button>
        ))}
      </div>

      {!fechasBien && <p className="care-error" role="alert">El regreso tiene que ser después de la llegada.</p>}

      {/* El mapa queda montado al cambiar de pestaña para no volver a cargarlo. */}
      <div id="panel-hoteles" role="tabpanel" aria-labelledby="pestana-hoteles" hidden={pestana !== "hoteles"}>
        {fechasBien && <>
          {e.mapa !== null && <div className="care-map"><p className="care-map-loading">Cargando hoteles…</p><iframe title={`Hoteles cerca de ${e.nombre}`} src={urlStay22({ aid: STAY22_AID, ...(e.mapa === "ciudad" ? { direccion: `${e.ciudad}, ${e.pais}` } : e.mapa ?? { lat: e.lat, lng: e.lng }), checkin: llegada, checkout: salida, titulo: e.nombre, adultos: personas })} /></div>}
          {e.mapa !== null && (e.precision === "ciudad" || e.mapa === "ciudad") && <p className="care-helper">Mapa centrado en {e.ciudad}{e.precision === "ciudad" ? ": aún no tenemos la sede exacta" : ""}.</p>}
          <a className="care-button care-button-secondary care-wide" href={urlHoteles({ aid: STAY22_AID, destino: `${e.ciudad}, ${e.pais}`, checkin: llegada, checkout: salida, adultos: personas })} target="_blank" rel="noopener noreferrer sponsored" onClick={() => contar("hoteles", e.slug)}>{e.mapa === null ? `Ver hoteles en ${e.ciudad}` : "Ver más hoteles"} <ArrowUpRight size={18} aria-hidden="true" />{FUERA}</a>
        </>}
      </div>

      {e.aeropuerto && <div id="panel-vuelos" role="tabpanel" aria-labelledby="pestana-vuelos" hidden={pestana !== "vuelos"}>
        <form className="care-flight" onSubmit={buscarVuelos} noValidate>
          <CiudadSalida valor={origen} onCambio={(v) => { setOrigen(v); setError(""); }} error={error} />
          <button className="care-button care-wide" disabled={!fechasBien}>Ver vuelos a {e.aeropuerto.nombre} <ArrowUpRight size={18} aria-hidden="true" />{FUERA}</button>
          {vuelos.length > 0 && <div className="care-vuelos">
            <h3>Los más baratos</h3>
            <ul>{vuelos.map((v) => {
              const tuyas = v.ida === llegada && v.vuelta === salida ? " · Tus fechas" : "";
              const enlace = { target: "_blank", rel: "noopener noreferrer sponsored", onClick: () => contar("vuelos", e.slug) };
              const buscar = { marker: TP_MARKER, adultos: personas };
              if (!v.tramos) return (
                <li key={`${v.aerolinea}${v.ida}${v.vuelta}${v.escalas}`}>
                  <a className="care-vuelo" href={urlVuelos({ ...buscar, origen: codigo!, destino: destino!, ida: v.ida, vuelta: v.vuelta })} {...enlace}>
                    <span><strong>{sinAnio(v.ida, v.vuelta)}</strong><small>{v.aerolinea && `${v.aerolinea} · `}{escalas(v.escalas)}{tuyas}</small></span>
                    <b>{dolares(v.usd)}</b><ArrowUpRight size={18} aria-hidden="true" />{FUERA}
                  </a>
                </li>
              );
              return (
                <li key={`tramos${v.ida}${v.vuelta}`}>
                  <div className="care-vuelo"><span><strong>{sinAnio(v.ida, v.vuelta)}</strong><small>Se compran por separado{tuyas}</small></span><b>{dolares(v.usd)}</b></div>
                  <div className="care-tramos">{v.tramos.map((t, n) => (
                    <a key={n} href={urlVuelos({ ...buscar, origen: n ? destino! : codigo!, destino: n ? codigo! : destino!, ida: t.fecha })} {...enlace}>
                      <span><strong>{n ? "Vuelta" : "Ida"} · {dolares(t.usd)}</strong><small>{t.aerolinea && `${t.aerolinea} · `}{escalas(t.escalas)}</small></span><ArrowUpRight size={16} aria-hidden="true" />{FUERA}
                    </a>
                  ))}</div>
                </li>
              );
            })}</ul>
            <p className="care-helper">Total por persona, ida y vuelta. Son precios que vieron otros viajeros hace poco y pueden cambiar.</p>
          </div>}
          {desde && !vuelos.length && <p className="care-helper">Referencia: desde US$ {desde.toLocaleString("es-PE")} por persona, ida y vuelta, en otras fechas de ese mes. Puede cambiar.</p>}
          {e.aeropuerto.km > 40 && <p className="care-helper">Es el aeropuerto más práctico, a unos {e.aeropuerto.km} km de {e.ciudad}.</p>}
        </form>
      </div>}
      {conAvisos && pestana === "vuelos" && vuelos.length > 0 && codigo && <AvisameVuelo slug={e.slug} origen={codigo} ciudad={origen.split(",")[0]} />}
      {fechasBien && <CuantoCuesta evento={e} costo={costoPorPersona({ ciudad: e.ciudad, iso: e.iso, llegada, salida, personas, vuelo: vuelos.find((v) => v.ida === llegada && v.vuelta === salida)?.usd ?? vuelos[0]?.usd ?? desde })}
        personas={personas} irAVuelos={e.aeropuerto && codigo !== destino ? [codigo ? "Ver en Vuelos" : "Elige desde dónde sales", () => { setPestana("vuelos"); document.getElementById("pestana-vuelos")?.scrollIntoView({ block: "center", behavior: "smooth" }); if (!codigo) setTimeout(() => document.querySelector<HTMLInputElement>("#panel-vuelos input")?.focus(), 300); }] : undefined} />}
      {fechasBien && <div className="care-invitar">
        <a className="care-button care-button-secondary" href={compartir} target="_blank" rel="noopener noreferrer" onClick={() => contar("compartir", e.slug)}><MessageCircle size={18} aria-hidden="true" /> Invitar a tu grupo{FUERA}</a>
        <button type="button" className="care-button care-button-secondary" onClick={copiar}>{copiado ? <><Check size={18} aria-hidden="true" /> Copiado</> : <><Link2 size={18} aria-hidden="true" /> Copiar enlace</>}</button>
      </div>}
      <p className="care-helper care-disclosure-line">Si reservas desde aquí, podemos ganar una comisión. A ti no te cuesta más.</p>
    </>
  );
}

/** Un total para decidir: vuelo más barato y hotel típico de la zona. La inscripción la pone cada organizador. */
function CuantoCuesta({ evento: e, costo: c, personas, irAVuelos }: { evento: Evento; costo: ReturnType<typeof costoPorPersona>; personas: number; irAVuelos?: [string, () => void] }) {
  return (
    <section className="care-costo" aria-labelledby="costo-titulo">
      <h3 id="costo-titulo"><Wallet size={18} aria-hidden="true" /> Cuánto cuesta ir</h3>
      <p className="care-costo-total"><strong>~{dolares(c.total)}</strong> por persona{c.vuelo === null ? ", sin el vuelo" : ""}</p>
      <dl>
        <div><dt>Vuelo, ida y vuelta</dt><dd>{c.vuelo !== null ? dolares(c.vuelo) : irAVuelos ? <button type="button" className="care-link" onClick={irAVuelos[1]}>{irAVuelos[0]}</button> : e.aeropuerto ? "Ya estás ahí" : "Sin aeropuerto cerca"}</dd></div>
        <div><dt>Hotel, {c.noches === 1 ? "1 noche" : `${c.noches} noches`}{personas > 1 ? ", compartiendo habitación" : ""}</dt><dd>~{dolares(c.hotel)}</dd></div>
        <div><dt>Inscripción</dt><dd><a className="care-link" href={e.url} target="_blank" rel="noopener noreferrer">En la web oficial</a></dd></div>
      </dl>
      <p className="care-helper">Es aproximado. El hotel es un precio típico de un hotel sencillo en {e.ciudad} y suele subir en fechas de carrera: el real lo ves en el mapa.</p>
    </section>
  );
}
