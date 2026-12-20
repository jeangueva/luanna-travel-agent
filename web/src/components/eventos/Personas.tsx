"use client";
import { Minus, Plus } from "lucide-react";

const MAX = 6;

/** Cuántas personas viajan, con − y +. Ocupa una sola línea. */
export function Personas({ valor, onCambio, titulo = "Personas" }: { valor: number; onCambio: (n: number) => void; titulo?: string }) {
  // aria-disabled y no disabled: al llegar al tope, el foco del teclado no se pierde.
  const boton = (paso: 1 | -1, nombre: string) => {
    const tope = paso < 0 ? valor <= 1 : valor >= MAX;
    return <button type="button" aria-label={nombre} aria-disabled={tope} onClick={() => { if (!tope) onCambio(valor + paso); }}>{paso < 0 ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}</button>;
  };
  return (
    <div className="care-field care-stepper" role="group" aria-label={titulo}>
      <span aria-hidden="true">{titulo}</span>
      <div>{boton(-1, "Quitar una persona")}<output>{valor}</output>{boton(1, "Agregar una persona")}</div>
    </div>
  );
}
