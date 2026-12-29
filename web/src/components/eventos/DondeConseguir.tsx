"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { contar } from "@/lib/clics";
import type { Cosa } from "@/lib/equipaje";
import { tiendaPara, urlTienda, type Tienda } from "@/lib/socios";
import { Panel } from "./Panel";

/** Los enlaces a la tienda viven dentro de este panel: se ven solo si la persona los pide. */
export function DondeConseguir({ cosas, slug, texto = "Ver dónde conseguirlas" }: { cosas: Cosa[]; slug?: string; texto?: string }) {
  const [tienda, setTienda] = useState<Tienda | null>(null);
  useEffect(() => setTienda(tiendaPara(navigator.language)), []);
  const lista = cosas.filter((c) => c.buscar);
  if (!tienda || !lista.length) return null;
  return (
    <Panel titulo="Dónde conseguirlo" className="care-button care-button-secondary" boton={<><ShoppingBag size={18} aria-hidden="true" /> {texto}</>}>
      {() => <>
        <ul className="care-filas">{lista.map((c) => (
          <li key={c.id}><a href={urlTienda(tienda, c.buscar!)} target="_blank" rel="noopener noreferrer sponsored" onClick={() => slug && contar("tienda", slug)}><span><strong>{c.nombre}</strong></span><ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (abre Amazon en otra pestaña)</span></a></li>
        ))}</ul>
        <p className="care-helper">Se abre la búsqueda en Amazon. En calidad de Afiliado de Amazon, Luanna obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables. A ti no te cuesta más.</p>
      </>}
    </Panel>
  );
}
