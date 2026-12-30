"use client";
import { useState } from "react";
import { Check, Link2, Share2, Users } from "lucide-react";
import { enlaceClub, MAX_NOMBRE, nombreClub } from "@/lib/club";
import { contar } from "@/lib/clics";
import { rangoFechas } from "@/lib/fechas";
import { Panel } from "./Panel";
import type { EventoResumen } from "./TarjetaEvento";

/** Un enlace con tus carreras, para amigos o para todo un club. */
export function CompartirLista({ lista }: { lista: EventoResumen[] }) {
  return <Panel titulo="Compartir con tu club" className="care-button care-button-secondary" boton={<><Users size={18} aria-hidden="true" /> Compartir con tu club</>}>{() => <Formulario lista={lista} />}</Panel>;
}
function Formulario({ lista }: { lista: EventoResumen[] }) {
  const [nombre, setNombre] = useState(""), [fuera, setFuera] = useState<string[]>([]), [copiado, setCopiado] = useState(false), [error, setError] = useState("");
  const van = lista.filter((e) => !fuera.includes(e.slug));
  const tactil = typeof navigator !== "undefined" && Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;
  async function compartir(ev: React.FormEvent) {
    ev.preventDefault();
    if (nombre.trim() && !nombreClub(nombre)) { setError("Usa solo letras y números, sin direcciones web."); return; }
    if (!van.length) { setError("Elige al menos una carrera."); return; }
    const url = enlaceClub(van.map((e) => e.slug), nombre);
    contar("compartir", van[0].slug);
    try {
      if (tactil) await navigator.share({ title: nombreClub(nombre) ? `Carreras de ${nombreClub(nombre)}` : "Nuestras carreras", url });
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2500); }
    } catch { /* Cerró el menú de compartir. */ }
  }
  return (
    <form className="care-aviso care-compartir-lista" onSubmit={compartir} noValidate>
      <p>Quien abra el enlace verá estas carreras y podrá guardar las que quiera.</p>
      <label className="care-field">Nombre del club o grupo (opcional)<input data-foco type="text" maxLength={MAX_NOMBRE} autoComplete="off" placeholder="Runners del parque" value={nombre} onChange={(x) => { setNombre(x.target.value); setError(""); }} /></label>
      {lista.length > 1 && <fieldset className="care-equipaje care-lista-elegir"><legend>Carreras</legend>{lista.map((e) => <label key={e.slug}><input type="checkbox" checked={!fuera.includes(e.slug)} onChange={() => { setFuera(fuera.includes(e.slug) ? fuera.filter((s) => s !== e.slug) : [...fuera, e.slug]); setError(""); }} /><i aria-hidden="true"><Check size={16} /></i><span><strong>{e.nombre}</strong><small>{rangoFechas(e.inicio, e.fin)}</small></span></label>)}</fieldset>}
      {error && <p className="care-error" role="alert">{error}</p>}
      <button className="care-button">{copiado ? <><Check size={18} aria-hidden="true" /> Enlace copiado</> : tactil ? <><Share2 size={18} aria-hidden="true" /> Compartir</> : <><Link2 size={18} aria-hidden="true" /> Copiar enlace</>}</button>
      <p className="care-helper">Si después cambias tus carreras, comparte un enlace nuevo.</p>
    </form>
  );
}
