"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Hotel, Plane } from "lucide-react";
import { urlHoteles, urlStay22, urlVuelos, ventanaEstadia } from "@/lib/afiliados";
import { STAY22_AID, TP_MARKER } from "@/lib/config";
import { contar } from "@/lib/clics";
import type { Evento } from "@/lib/eventos-types";
import { sumarDias } from "@/lib/fechas";

const FUERA = <span className="sr-only"> (abre otra pestaña)</span>;
const ORIGEN_GUARDADO = "luanna-origen";
const PESTANAS = [["hoteles", "Hoteles", Hotel], ["vuelos", "Vuelos", Plane]] as const;
type Pestana = (typeof PESTANAS)[number][0];

/** Dos pestañas. Las fechas están encima porque valen para ambas. */
export function PlanViaje({ evento: e, hoy }: { evento: Evento; hoy: string }) {
  const sugerida = ventanaEstadia(e.inicio, e.fin);
  const [pestana, setPestana] = useState<Pestana>("hoteles");
  const [llegada, setLlegada] = useState(sugerida.checkin < hoy ? hoy : sugerida.checkin);
  const [salida, setSalida] = useState(sugerida.checkout);
  const [personas, setPersonas] = useState(1);
  const [origen, setOrigen] = useState("");
  const [aeropuertos, setAeropuertos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const pedidos = useRef(false);
  const fechasBien = Boolean(llegada && salida && salida > llegada);
  const pestanas = PESTANAS.filter(([id]) => id === "hoteles" || e.aeropuerto);

  useEffect(() => { try { setOrigen(localStorage.getItem(ORIGEN_GUARDADO) ?? ""); } catch { /* Sin almacenamiento, se escribe de nuevo. */ } }, []);

  // Lo que pasa dentro del mapa es de Stay22; desde fuera solo se sabe que alguien lo tocó.
  useEffect(() => {
    const alSalir = () => { if (document.activeElement?.tagName === "IFRAME") contar("mapa", e.slug); };
    window.addEventListener("blur", alSalir);
    return () => window.removeEventListener("blur", alSalir);
  }, [e.slug]);

  function cargarAeropuertos() {
    if (pedidos.current) return;
    pedidos.current = true;
    fetch("/aeropuertos.json").then((r) => (r.ok ? r.json() : [])).then(setAeropuertos).catch(() => { pedidos.current = false; });
  }
  function conFlechas(ev: React.KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight"].includes(ev.key) || pestanas.length < 2) return;
    const otra = pestana === "hoteles" ? "vuelos" : "hoteles";
    setPestana(otra);
    document.getElementById(`pestana-${otra}`)?.focus();
  }
  function buscarVuelos(ev: React.FormEvent) {
    ev.preventDefault();
    const codigo = /\(([A-Z]{3})\)\s*$/.exec(origen)?.[1] ?? (/^[a-z]{3}$/i.test(origen.trim()) ? origen.trim().toUpperCase() : "");
    if (!codigo) { setError("Elige tu ciudad de la lista."); return; }
    if (codigo === e.aeropuerto!.codigo) { setError("Ya estás en la ciudad de la competencia."); return; }
    setError("");
    try { localStorage.setItem(ORIGEN_GUARDADO, origen); } catch { /* Solo es una comodidad. */ }
    contar("vuelos", e.slug);
    window.open(urlVuelos({ marker: TP_MARKER, origen: codigo, destino: e.aeropuerto!.codigo, ida: llegada, vuelta: salida, adultos: personas }), "_blank", "noopener");
  }

  return (
    <>
      <div className="care-trip">
        <label className="care-field">Llegada<input type="date" value={llegada} min={hoy} onChange={(x) => { setLlegada(x.target.value); if (x.target.value && salida <= x.target.value) setSalida(sumarDias(x.target.value, 1)); }} /></label>
        <label className="care-field">Regreso<input type="date" value={salida} min={llegada} onChange={(x) => setSalida(x.target.value)} /></label>
        <label className="care-field">Personas<select value={personas} onChange={(x) => setPersonas(+x.target.value)}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      </div>

      <div className="care-big-tabs" role="tablist" aria-label="Tu viaje" onKeyDown={conFlechas}>
        {pestanas.map(([id, nombre, Icono]) => (
          <button key={id} type="button" role="tab" id={`pestana-${id}`} aria-controls={`panel-${id}`} aria-selected={pestana === id} tabIndex={pestana === id ? 0 : -1} onClick={() => setPestana(id)}>
            <Icono size={24} aria-hidden="true" /> {nombre}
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
          <label className="care-field" htmlFor="origen">¿Desde dónde sales?
            <input id="origen" list="aeropuertos" autoComplete="off" value={origen} onFocus={cargarAeropuertos} onChange={(x) => { setOrigen(x.target.value); setError(""); }} placeholder="Tu ciudad" aria-invalid={Boolean(error)} aria-describedby={error ? "origen-error" : undefined} />
          </label>
          <datalist id="aeropuertos">{aeropuertos.map((a) => <option key={a} value={a} />)}</datalist>
          {error && <p id="origen-error" className="care-error" role="alert">{error}</p>}
          <button className="care-button care-wide" disabled={!fechasBien}>Ver vuelos a {e.aeropuerto.nombre} <ArrowUpRight size={18} aria-hidden="true" />{FUERA}</button>
          {e.aeropuerto.km > 40 && <p className="care-helper">Es el aeropuerto más práctico, a unos {e.aeropuerto.km} km de {e.ciudad}.</p>}
        </form>
      </div>}
      <p className="care-helper care-disclosure-line">Si reservas desde aquí, podemos ganar una comisión. A ti no te cuesta más.</p>
    </>
  );
}
