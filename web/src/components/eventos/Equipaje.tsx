"use client";
import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { equipaje, guardarEquipaje, leerEquipaje } from "@/lib/equipaje";
import type { Evento } from "@/lib/eventos-types";
import { DondeConseguir } from "./DondeConseguir";

/** Lista para marcar. Lo que falta, y solo eso, se puede buscar en la tienda. */
export function Equipaje({ evento: e, real }: { evento: Pick<Evento, "slug" | "categoria" | "guia">; real: boolean }) {
  const grupos = useMemo(() => equipaje(e, real), [e, real]), todas = grupos.flatMap((g) => g.cosas);
  const [listas, setListas] = useState<string[]>([]);
  useEffect(() => setListas(leerEquipaje(e.slug)), [e.slug]);
  const faltan = todas.filter((c) => !listas.includes(c.id));
  function marcar(id: string) { const n = listas.includes(id) ? listas.filter((x) => x !== id) : [...listas, id]; setListas(n); guardarEquipaje(e.slug, n); }
  return (
    <>
      <p className="care-equipaje-cuenta" role="status">{faltan.length ? <><strong>{todas.length - faltan.length} de {todas.length}</strong> listas</> : <strong>Tienes todo. ¡Buen viaje!</strong>}</p>
      {grupos.map((g) => (
        <fieldset key={g.titulo} className="care-equipaje"><legend>{g.titulo}</legend>
          {g.cosas.map((c) => (
            <label key={c.id}><input type="checkbox" checked={listas.includes(c.id)} onChange={() => marcar(c.id)} /><i aria-hidden="true"><Check size={16} /></i><span><strong>{c.nombre}</strong>{c.nota && <small>{c.nota}</small>}</span></label>
          ))}
        </fieldset>
      ))}
      <div className="care-more"><DondeConseguir cosas={faltan} slug={e.slug} texto="Ver dónde conseguir lo que falta" /></div>
    </>
  );
}
