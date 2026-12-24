"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ALTA } from "@/lib/afiliados";
import type { Evento } from "@/lib/eventos-types";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { condiciones } from "@/lib/condiciones";
import { rangoFechas } from "@/lib/fechas";
import { nochePromedio } from "@/lib/hotel";
import { cuandoLlegar } from "./GuiaCarrera";
import { falta, leerTemporada, limpiar } from "@/lib/temporada";

export const MAX_COMPARAR = 3;
export type ParaComparar = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "iso" | "aeropuerto" | "detalle" | "abierta" | "guia">;

const clima = (e: ParaComparar) => (e.guia ? `${e.guia.min} a ${e.guia.max} °C` : "—");
const lluvia = (e: ParaComparar) => (!e.guia ? "—" : e.guia.lluvia < 25 ? "Casi no llueve" : e.guia.lluvia < 100 ? "Puede llover" : "Época de lluvia");
const altura = (e: ParaComparar) => (!e.guia ? "—" : `${e.guia.alt.toLocaleString("es-PE")} m${e.guia.alt >= ALTA ? ", se siente" : ""}`);

const FILAS: [string, (e: ParaComparar) => string][] = [
  ["Fecha", (e) => `${rangoFechas(e.inicio, e.fin)} · ${falta(e.inicio).toLowerCase()}`],
  ["Lugar", (e) => `${e.ciudad}, ${e.pais}`],
  ["Deporte", (e) => ETIQUETA_CATEGORIA[e.categoria]],
  ["Distancias", (e) => e.detalle?.replace(/^Distancias: /i, "") ?? "En la web oficial"],
  ["Condiciones", (e) => { const c = condiciones(e); return c ? `${c.nivel}. ${c.porque}` : "—"; }],
  ["Clima habitual", clima],
  ["Lluvia", lluvia],
  ["Altitud", altura],
  ["Cuándo llegar", (e) => (e.guia ? cuandoLlegar(e, e.guia.alt).split(",")[0].replace(/:.*/, "") : "—")],
  ["Hotel sencillo", (e) => `~US$\u00a0${nochePromedio(e.ciudad, e.iso)} la noche`],
  ["Aeropuerto", (e) => (e.aeropuerto ? `${e.aeropuerto.nombre} (${e.aeropuerto.codigo}), a ${e.aeropuerto.km} km` : "Sin aeropuerto cerca")],
  ["Inscripción", (e) => (e.abierta ? "Abierta" : "Aún no abre o sin dato")],
];

/** Hasta tres carreras lado a lado. Lee ?c=a,b,c; sin eso, las primeras de Mi temporada. */
export function Comparar({ eventos }: { eventos: ParaComparar[] }) {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => {
    const c = limpiar((new URLSearchParams(window.location.search).get("c") ?? "").split(","));
    setSlugs((c.length ? c : leerTemporada()).slice(0, MAX_COMPARAR));
  }, []);
  if (!slugs) return <p className="care-helper" role="status">Cargando…</p>;
  const lista = slugs.map((s) => eventos.find((e) => e.slug === s)).filter((e): e is ParaComparar => Boolean(e));
  if (lista.length < 2) return (
    <div className="care-panel care-empty"><h3>Elige al menos dos carreras</h3><p>Guarda las que te interesan y compáralas desde Mi temporada.</p><a className="care-button" href="/">Ver competencias</a></div>
  );
  return (
    <div className="care-comparar-wrap">
      <table className="care-comparar">
        <thead><tr><td /> {lista.map((e) => <th key={e.slug} scope="col"><a href={`/eventos/${e.categoria}/${e.slug}`}>{e.nombre}<ArrowUpRight size={16} aria-hidden="true" /></a></th>)}</tr></thead>
        <tbody>{FILAS.map(([nombre, valor]) => (
          <tr key={nombre}><th scope="row">{nombre}</th>{lista.map((e) => <td key={e.slug}>{valor(e)}</td>)}</tr>
        ))}</tbody>
      </table>
      <p className="care-helper">El clima es el promedio de ese mes y el hotel, un precio típico de un hotel sencillo. Confirma todo en la web oficial.</p>
    </div>
  );
}
