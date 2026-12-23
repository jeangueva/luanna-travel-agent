"use client";
import { useState } from "react";
import { Car, X } from "lucide-react";
import { codigoDe, entender } from "@/lib/aeropuertos";
import { CiudadSalida, cargarAeropuertos } from "./CiudadSalida";
import { Panel } from "./Panel";

const ORIGEN_GUARDADO = "luanna-origen";
/** Unas seis horas por carretera, contando que la ruta no va en línea recta. */
export const RADIO_KM = 450;
export interface Cerca { codigo: string; ciudad: string; pos: [number, number] }

let posiciones: Promise<Record<string, [number, number]>> | null = null;
export const cargarPosiciones = (): Promise<Record<string, [number, number]>> => (posiciones ??= fetch("/aeropuertos-pos.json").then((r) => (r.ok ? r.json() : {})).catch(() => { posiciones = null; return {}; }));

/** Distancia en línea recta, en km. */
export function km(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export async function cercaDe(texto: string): Promise<Cerca | null> {
  const codigo = codigoDe(texto) || entender(await cargarAeropuertos(), texto), pos = codigo ? (await cargarPosiciones())[codigo] : undefined;
  if (!codigo || !pos) return null;
  const nombre = (await cargarAeropuertos()).find((a) => codigoDe(a) === codigo) ?? texto;
  return { codigo, ciudad: nombre.split(",")[0], pos };
}

/** Elige tu ciudad y la lista muestra lo que queda a unas horas por tierra. */
export function CercaDeTi({ cerca, onCambio }: { cerca: Cerca | null; onCambio: (c: Cerca | null) => void }) {
  const [texto, setTexto] = useState(() => { try { return localStorage.getItem(ORIGEN_GUARDADO) ?? ""; } catch { return ""; } });
  const [error, setError] = useState("");
  if (cerca) return (
    <button type="button" className="care-cerca care-cerca-activa" onClick={() => onCambio(null)}>
      <Car size={18} aria-hidden="true" /> A menos de {RADIO_KM} km de {cerca.ciudad} <X size={16} aria-hidden="true" /><span className="sr-only"> (quitar)</span>
    </button>
  );
  return (
    <Panel titulo="Cerca de ti, sin avión" className="care-cerca" boton={<><Car size={18} aria-hidden="true" /> Cerca de ti, sin avión</>}>
      {(cerrar) => (
        <form className="care-aviso" noValidate onSubmit={async (ev) => {
          ev.preventDefault();
          const c = await cercaDe(texto);
          if (!c) { setError("Elige tu ciudad de la lista."); return; }
          try { localStorage.setItem(ORIGEN_GUARDADO, texto); } catch { /* Solo es una comodidad. */ }
          onCambio(c); cerrar();
        }}>
          <p>Competencias a menos de {RADIO_KM} km en línea recta: unas horas en bus o auto.</p>
          <CiudadSalida valor={texto} onCambio={(v) => { setTexto(v); setError(""); }} error={error} etiqueta="¿Dónde vives?" />
          <button className="care-button care-wide">Ver las cercanas</button>
        </form>
      )}
    </Panel>
  );
}
