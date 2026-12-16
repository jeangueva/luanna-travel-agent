"use client";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { urlHoteles, urlStay22, urlVuelos, ventanaEstadia } from "@/lib/afiliados";
import { STAY22_AID, TP_MARKER } from "@/lib/config";
import type { Evento } from "@/lib/eventos-types";
import { sumarDias } from "@/lib/fechas";

const FUERA = <span className="sr-only"> (abre otra pestaña)</span>;

/** Las fechas se eligen una vez y valen para los hoteles y para los vuelos. */
export function PlanViaje({ evento: e, hoy }: { evento: Evento; hoy: string }) {
  const sugerida = ventanaEstadia(e.inicio, e.fin);
  const [llegada, setLlegada] = useState(sugerida.checkin < hoy ? hoy : sugerida.checkin);
  const [salida, setSalida] = useState(sugerida.checkout);
  const [personas, setPersonas] = useState(1);
  const [origen, setOrigen] = useState("");
  const [aeropuertos, setAeropuertos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const pedidos = useRef(false);
  const fechasBien = Boolean(llegada && salida && salida > llegada);

  function cargarAeropuertos() {
    if (pedidos.current) return;
    pedidos.current = true;
    fetch("/aeropuertos.json").then((r) => (r.ok ? r.json() : [])).then(setAeropuertos).catch(() => { pedidos.current = false; });
  }
  function buscarVuelos(ev: React.FormEvent) {
    ev.preventDefault();
    const codigo = /\(([A-Z]{3})\)\s*$/.exec(origen)?.[1] ?? (/^[a-z]{3}$/i.test(origen.trim()) ? origen.trim().toUpperCase() : "");
    if (!codigo) { setError("Elige tu ciudad de la lista, o escribe el código del aeropuerto (por ejemplo, BOG)."); return; }
    if (codigo === e.aeropuerto!.codigo) { setError("Ese es el mismo aeropuerto de la competencia."); return; }
    setError("");
    window.open(urlVuelos({ marker: TP_MARKER, origen: codigo, destino: e.aeropuerto!.codigo, ida: llegada, vuelta: salida, adultos: personas }), "_blank", "noopener");
  }

  return (
    <div className="care-result">
      <section className="care-panel" aria-labelledby="fechas">
        <h2 id="fechas">¿Cuándo viajas?</h2>
        <p>Te sugerimos llegar un día antes y volver al día siguiente. Cámbialo como quieras.</p>
        <div className="care-field-grid care-field-grid-3">
          <label className="care-field">Llegada<input type="date" value={llegada} min={hoy} onChange={(x) => { setLlegada(x.target.value); if (x.target.value && salida <= x.target.value) setSalida(sumarDias(x.target.value, 1)); }} /></label>
          <label className="care-field">Regreso<input type="date" value={salida} min={llegada} onChange={(x) => setSalida(x.target.value)} /></label>
          <label className="care-field">Personas<select value={personas} onChange={(x) => setPersonas(+x.target.value)}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        {!fechasBien && <p className="care-error" role="alert">El regreso tiene que ser después de la llegada.</p>}
      </section>

      {fechasBien && <section className="care-panel" aria-labelledby="hoteles">
        <h2 id="hoteles">Dónde dormir cerca</h2>
        <p>{e.precision === "sede" ? "El mapa está centrado en el lugar del evento." : `Aún no tenemos el punto exacto del evento, así que el mapa está centrado en ${e.ciudad}. Confirma la sede antes de reservar.`}</p>
        <div className="care-map"><p className="care-map-loading">Cargando el mapa de hoteles…</p><iframe title={`Mapa de alojamientos cerca de ${e.nombre}`} loading="lazy" src={urlStay22({ aid: STAY22_AID, lat: e.lat, lng: e.lng, checkin: llegada, checkout: salida, titulo: e.nombre })} /></div>
        <a className="care-text-link" href={urlHoteles({ aid: STAY22_AID, destino: `${e.ciudad}, ${e.pais}`, checkin: llegada, checkout: salida, adultos: personas })} target="_blank" rel="noopener noreferrer sponsored">Ver hoteles en Booking <ArrowUpRight size={18} aria-hidden="true" />{FUERA}</a>
      </section>}

      {fechasBien && e.aeropuerto && <section className="care-panel" aria-labelledby="vuelos">
        <h2 id="vuelos">Cómo llegar en avión</h2>
        <p>El aeropuerto más práctico es {e.aeropuerto.nombre} ({e.aeropuerto.codigo}){e.aeropuerto.km > 40 ? `, a unos ${e.aeropuerto.km} km en línea recta. Calcula también el traslado.` : "."}</p>
        <form onSubmit={buscarVuelos} noValidate>
          <label className="care-field" htmlFor="origen">¿Desde dónde sales?
            <input id="origen" list="aeropuertos" autoComplete="off" value={origen} onFocus={cargarAeropuertos} onChange={(x) => { setOrigen(x.target.value); setError(""); }} placeholder="Escribe tu ciudad" aria-invalid={Boolean(error)} aria-describedby={error ? "origen-error" : undefined} />
          </label>
          <datalist id="aeropuertos">{aeropuertos.map((a) => <option key={a} value={a} />)}</datalist>
          {error && <p id="origen-error" className="care-error" role="alert">{error}</p>}
          <button className="care-button care-form-button">Buscar vuelos <ArrowUpRight size={18} aria-hidden="true" />{FUERA}</button>
        </form>
      </section>}
      <p className="care-helper">Reservas directamente en cada sitio. Si lo haces desde aquí, pueden pagarnos una comisión; a ti no te cuesta más.</p>
    </div>
  );
}
