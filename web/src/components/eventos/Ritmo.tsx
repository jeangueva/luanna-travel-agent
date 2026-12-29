"use client";
import { useState } from "react";
import type { Evento } from "@/lib/eventos-types";
import { distancias, nutricion, pasos, ritmo, unidadDe } from "@/lib/ritmo";

const rango = ([a, b]: [number, number]) => (a === b ? String(a) : `${a} a ${b}`);

/** Ritmo parejo y cuánto comer y tomar. Números generales, sin nada a la venta. */
export function Ritmo({ evento: e }: { evento: Pick<Evento, "categoria" | "detalle" | "guia"> }) {
  const opciones = distancias(e.categoria, e.detalle), unidad = unidadDe(e.categoria);
  const primera = opciones[opciones.length > 2 ? 1 : 0];
  const [km, setKm] = useState(primera?.km ?? 0);
  const [h, setH] = useState(String(Math.floor((primera?.minutos ?? (e.categoria === "hyrox" ? 90 : 360)) / 60))), [m, setM] = useState(String((primera?.minutos ?? (e.categoria === "hyrox" ? 90 : 360)) % 60));
  const minutos = (Number(h) || 0) * 60 + (Number(m) || 0), vale = minutos >= 5 && minutos <= 2880 && Number(m) < 60;
  const n = nutricion(minutos), calor = e.categoria !== "hyrox" && (e.guia?.max ?? 0) >= 28;
  function elegir(k: number, min: number) { setKm(k); setH(String(Math.floor(min / 60))); setM(String(min % 60)); }
  return (
    <section className="care-ritmo" aria-labelledby="ritmo">
      <h2 id="ritmo">{opciones.length ? "Tu ritmo y qué comer" : "Qué comer y tomar"}</h2>
      {opciones.length > 1 && <div className="care-elegir" role="group" aria-label="Distancia">{opciones.map((o) => <button key={o.nombre} type="button" aria-pressed={o.km === km} onClick={() => elegir(o.km, o.minutos)}>{o.nombre}</button>)}</div>}
      <fieldset className="care-tiempo"><legend>¿En cuánto tiempo quieres llegar?</legend>
        <label><input type="number" inputMode="numeric" min={0} max={48} value={h} onChange={(x) => setH(x.target.value)} /> h</label>
        <label><input type="number" inputMode="numeric" min={0} max={59} value={m} onChange={(x) => setM(x.target.value)} /> min</label>
      </fieldset>
      {!vale ? <p className="care-helper" role="status">Escribe un tiempo, por ejemplo 2 h y 15 min.</p> : <>
        <dl className="care-datos" role="status">
          {km > 0 && <div><dt>Ritmo</dt><dd>{ritmo(km, minutos, unidad)}</dd></div>}
          <div><dt>Carbohidratos</dt><dd>{n.carbos ? `${rango(n.carbos)} g por hora` : "No hacen falta"}</dd></div>
          {n.carbos && <div><dt>En geles</dt><dd>{rango(n.geles)} en total</dd></div>}
          <div><dt>Agua</dt><dd>{rango(n.agua)} ml por hora</dd></div>
        </dl>
        {km > 0 && unidad === "km" && e.categoria === "running" && <details><summary>Por dónde pasar y cuándo</summary><ul>{pasos(km, minutos).map((p) => <li key={p.km}><span>{p.km}</span><b>{p.tiempo}</b></li>)}</ul></details>}
        <p className="care-helper">{calor && "Suele hacer calor: vas a necesitar más agua y sales. "}{e.categoria === "trail" && "En la montaña el ritmo cambia mucho con las subidas: úsalo como promedio. "}Son rangos generales, con geles de 25 g. Pruébalos antes entrenando y, si tienes una condición de salud, pregunta a un médico.</p>
      </>}
    </section>
  );
}
