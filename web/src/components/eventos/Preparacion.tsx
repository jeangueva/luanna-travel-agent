"use client";
import { useEffect, useState } from "react";
import type { Evento } from "@/lib/eventos-types";
import { cercanas, semanasAntes, type Previa } from "@/lib/preparacion";
import { cercaDe } from "./CercaDeTi";
import { TarjetaEvento } from "./TarjetaEvento";

/** Una o dos carreras para llegar mejor a la grande. Sin ninguna cerca, no aparece. */
export function Preparacion({ evento: e, previas }: { evento: Pick<Evento, "categoria" | "inicio" | "lat" | "lng">; previas: Previa[] }) {
  const [casa, setCasa] = useState<{ lat: number; lng: number; ciudad: string } | null>(null);
  useEffect(() => {
    if (!previas.length) return;
    let guardada = "";
    try { guardada = localStorage.getItem("luanna-origen") ?? ""; } catch { /* Se usa la sede. */ }
    if (guardada) void cercaDe(guardada).then((c) => c && setCasa({ lat: c.pos[0], lng: c.pos[1], ciudad: c.ciudad }));
  }, [previas]);
  const lista = cercanas(previas, casa ?? e);
  if (!lista.length) return null;
  return (
    <section className="care-previas" aria-labelledby="previas">
      <h2 id="previas">Una carrera de preparación</h2>
      <p>Te sirve para probar ritmo, comida y equipo. {e.categoria === "hyrox" ? "No vayas a tope: guarda fuerzas para la tuya." : "Elige una distancia más corta que la de tu carrera y no vayas a tope."}</p>
      <ul className="care-event-list">{lista.map((x) => <li key={x.slug}><TarjetaEvento evento={x} nota={semanasAntes(x, e.inicio)} /></li>)}</ul>
      <p className="care-helper">{lista.length > 1 ? "Las más cercanas" : "La más cercana"} a {casa ? casa.ciudad : "la sede"}, de 3 a 8 semanas antes.</p>
    </section>
  );
}
