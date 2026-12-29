"use client";
import { useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import { SITE_URL } from "@/lib/config";
import { rangoFechas } from "@/lib/fechas";
import type { EventoResumen } from "./TarjetaEvento";

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const codigoInsertar = (slug: string, nombre: string) => `<iframe src="${SITE_URL}/insertar/${slug}" title="Hoteles y vuelos para ${nombre.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" width="100%" height="250" style="border:0;max-width:560px" loading="lazy"></iframe>`;

/** El organizador busca su carrera y copia el código para su web. */
export function Insertar({ eventos }: { eventos: EventoResumen[] }) {
  const [texto, setTexto] = useState(""), [e, setE] = useState<EventoResumen | null>(null), [copiado, setCopiado] = useState(false);
  const t = plano(texto).trim(), lista = t.length < 2 ? [] : eventos.filter((x) => plano(`${x.nombre} ${x.ciudad}`).includes(t)).slice(0, 5);
  async function copiar() { try { await navigator.clipboard.writeText(codigoInsertar(e!.slug, e!.nombre)); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* Se copia a mano. */ } }
  if (e) return (
    <div className="care-insertar">
      <iframe src={`/insertar/${e.slug}`} title={`Así se ve: ${e.nombre}`} />
      <textarea readOnly aria-label="Código para tu web" value={codigoInsertar(e.slug, e.nombre)} rows={4} onFocus={(x) => x.target.select()} />
      <div className="care-more"><button type="button" className="care-button" onClick={copiar}>{copiado ? <><Check size={18} aria-hidden="true" /> Copiado</> : <><Copy size={18} aria-hidden="true" /> Copiar código</>}</button><button type="button" className="care-button care-button-secondary" onClick={() => setE(null)}>Elegir otra</button></div>
    </div>
  );
  return (
    <div className="care-insertar">
      <label className="care-search"><span className="sr-only">Busca tu competencia</span><Search size={20} aria-hidden="true" /><input type="search" value={texto} onChange={(x) => setTexto(x.target.value)} placeholder="Busca tu competencia" /></label>
      {lista.length > 0 && <ul className="care-filas">{lista.map((x) => <li key={x.slug}><button type="button" onClick={() => setE(x)}><span><strong>{x.nombre}</strong><small>{rangoFechas(x.inicio, x.fin)} · {x.ciudad}</small></span></button></li>)}</ul>}
      {t.length >= 2 && !lista.length && <p role="status">No la encontramos. <a className="care-link" href="/agregar">Agrégala gratis</a> y vuelve cuando aparezca.</p>}
    </div>
  );
}
