"use client";
import { useState } from "react";
import { hoyISO, sumarDias } from "@/lib/fechas";
import { libreValido, type Libre } from "@/lib/libre";

/** "Tengo libre del 10 al 20 de abril", al final del panel de fecha. */
export function FechasLibres({ valor, onCambio }: { valor: Libre | null; onCambio: (l: Libre) => void }) {
  const hoy = hoyISO(), [desde, setDesde] = useState(valor?.desde ?? ""), [hasta, setHasta] = useState(valor?.hasta ?? ""), [error, setError] = useState("");
  return (
    <form className="care-libre" noValidate onSubmit={(ev) => { ev.preventDefault(); const l = { desde, hasta }; if (libreValido(l, hoy)) onCambio(l); else setError(!desde || !hasta ? "Elige las dos fechas." : "Revisa las fechas: la segunda va después de la primera."); }}>
      <h3>¿Tienes días libres?</h3>
      <div>
        <label className="care-field">Desde<input type="date" value={desde} min={hoy} onChange={(x) => { const a = x.target.value; setDesde(a); setError(""); if (a && (!hasta || hasta < a)) setHasta(sumarDias(a, 9)); }} /></label>
        <label className="care-field">Hasta<input type="date" value={hasta} min={desde || hoy} onChange={(x) => { setHasta(x.target.value); setError(""); }} /></label>
      </div>
      {error && <p className="care-error" role="alert">{error}</p>}
      <button className="care-button care-wide">Ver qué puedo correr</button>
    </form>
  );
}
