"use client";
import { HandCoins } from "lucide-react";
import { Panel } from "../eventos/Panel";

/** Página de Ko-fi. Mientras esté vacía, el botón explica que llega pronto. */
export const KOFI = "";

const Boton = () => <><HandCoins size={18} aria-hidden="true" /><span className="care-apoyo-texto">Apóyanos</span></>;

export function Apoyanos() {
  if (KOFI) return <a className="care-pill care-apoyo" href={KOFI} target="_blank" rel="noopener noreferrer" aria-label="Apóyanos en Ko-fi (abre otra pestaña)"><Boton /></a>;
  return (
    <Panel titulo="Apóyanos" className="care-pill care-apoyo" boton={<Boton />}>
      {() => <p className="care-apoyo-nota">Luanna es gratis y la hacemos con cariño. Muy pronto podrás invitarnos un café en Ko-fi para ayudarnos a seguir sumando competencias. Gracias por querer apoyar.</p>}
    </Panel>
  );
}
