"use client";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Bike, CarTaxiFront, ShieldCheck, Smartphone, Ticket, type LucideIcon } from "lucide-react";
import { CON_BICI } from "@/lib/afiliados";
import { contar } from "@/lib/clics";
import type { Evento } from "@/lib/eventos-types";
import { enlaceSocio, SOCIOS, type Socio } from "@/lib/socios";

type Fila = { socio: Socio; Icono: LucideIcon; titulo: string; texto: string };
type ParaViaje = Pick<Evento, "slug" | "categoria" | "ciudad" | "pais" | "lat" | "lng" | "precision" | "aeropuerto">;
const servicios = (e: ParaViaje) => ["Restaurantes de pasta", "Supermercado", "Farmacia", "Masaje deportivo", CON_BICI.includes(e.categoria) ? "Taller de bicicletas" : "Tienda deportiva"];

export function ParaElViaje({ evento: e }: { evento: ParaViaje }) {
  // El país sale de la ciudad que ya escribió para buscar vuelos. Sin ella no se sabe, y se dice.
  const [desde, setDesde] = useState<string | null>(null);
  useEffect(() => { try { setDesde(/,\s*([^,]+?)\s*\([A-Z]{3}\)$/.exec(localStorage.getItem("luanna-origen") ?? "")?.[1] ?? null); } catch { /* No se sabe. */ } }, []);
  const deCasa = desde === e.pais, afuera = desde ? "" : "Si vienes de otro país. ";
  const antes: Fila[] = [
    ...(deCasa ? [] : [
      { socio: "esim" as const, Icono: Smartphone, titulo: "Internet al llegar", texto: `${afuera}Una eSIM se instala antes de salir.` },
      { socio: "seguro" as const, Icono: ShieldCheck, titulo: "Seguro de viaje", texto: `${afuera}Confirma que cubra la competencia: muchos no lo hacen.` },
    ]),
    ...(e.aeropuerto ? [{ socio: "traslado" as const, Icono: CarTaxiFront, titulo: "Del aeropuerto al hotel", texto: `${e.aeropuerto.nombre}, a unos ${e.aeropuerto.km} km.${CON_BICI.includes(e.categoria) ? " Pide espacio para la bici." : ""}` }] : []),
  ].filter((f) => SOCIOS[f.socio]);
  const despues: Fila[] = SOCIOS.tours ? [{ socio: "tours", Icono: Ticket, titulo: `Qué hacer en ${e.ciudad}`, texto: "Paseos y entradas para cuando ya corriste." }] : [];
  const fila = ({ socio, Icono, titulo, texto }: Fila) => (
    <li key={socio}><a href={enlaceSocio(SOCIOS[socio], e.ciudad)} target="_blank" rel="noopener noreferrer sponsored" onClick={() => contar("socio", e.slug)}><Icono size={22} aria-hidden="true" /><span><strong>{titulo}</strong><small>{texto}</small></span><ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (abre otra pestaña)</span></a></li>
  );
  const bici = CON_BICI.includes(e.categoria);
  return (
    <>
      {(antes.length > 0 || bici) && <><h2>Antes de salir</h2><ul className="care-filas">
        {bici && <li><a href="/viajar-con-bici"><Bike size={22} aria-hidden="true" /><span><strong>Viajar con la bici</strong><small>Cuánto cobra cada aerolínea y cómo embalarla.</small></span><ArrowRight size={18} aria-hidden="true" /></a></li>}
        {antes.map(fila)}
      </ul></>}
      <nav className="care-cerca-sede" aria-label="Servicios cerca"><h2>{e.precision === "sede" ? "Cerca de la sede" : `En ${e.ciudad}`}</h2>
        <ul>{servicios(e).map((s) => <li key={s}><a href={`https://www.google.com/maps/search/${encodeURIComponent(s)}/@${e.lat},${e.lng},14z`} target="_blank" rel="noopener noreferrer">{s}<span className="sr-only"> (abre Google Maps en otra pestaña)</span></a></li>)}</ul>
      </nav>
      {despues.length > 0 && <><h2>Después de la carrera</h2><ul className="care-filas">{despues.map(fila)}</ul></>}
      {antes.length + despues.length > 0 && <p className="care-helper">Si compras desde estos enlaces, podemos ganar una comisión. A ti no te cuesta más.</p>}
    </>
  );
}
