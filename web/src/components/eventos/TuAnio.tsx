"use client";
import { Sparkles } from "lucide-react";
import type { Corrida } from "@/lib/historial";
import { resumenAnual } from "@/lib/anio";
import { CompartirImagen } from "./CompartirImagen";

/** Solo en diciembre y enero, y solo si corriste algo ese año. */
export function TuAnio({ lista, hoy }: { lista: Corrida[]; hoy: string }) {
  const r = resumenAnual(lista, hoy);
  if (!r) return null;
  return <div className="care-more care-tu-anio"><CompartirImagen opciones={[{ slug: r.lista[0].slug, nombre: `tu ${r.anio} en carreras` }]} tipo="anio" titulo={`Tu ${r.anio} en carreras`} className="care-button" boton={<><Sparkles size={18} aria-hidden="true" /> Tu {r.anio} en carreras</>}
    // Se dibuja aquí: tus carreras no salen de este navegador.
    crear={async () => (await import("@/lib/anio-imagen")).dibujarAnio(r)} /></div>;
}
