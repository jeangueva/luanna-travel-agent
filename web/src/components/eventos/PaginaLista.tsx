import type { ReactNode } from "react";
import { Titular } from "@/components/care/Escena";
import { Paisajes } from "@/components/care/Paisajes";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import type { Categoria, Evento } from "@/lib/eventos-types";
import { ContarVisita } from "./Contar";
import { TarjetaEvento } from "./TarjetaEvento";

export interface Seccion { titulo?: string; /** El título enlaza a una página más completa. */ href?: string; lista: Evento[] }
export interface Enlaces { titulo: string; enlaces: { href: string; nombre: string; n: number }[] }

/** Páginas para quien busca en Google: por país, por ciudad y por mes. Un paisaje, una lista y adónde seguir. */
export function PaginaLista({ titulo, bajada, deporte, secciones, acciones, otros = [] }: { titulo: string; bajada: string; deporte: Categoria; secciones: Seccion[]; acciones?: ReactNode; otros?: Enlaces[] }) {
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <ContarVisita accion="portada" />
        <div className="care-hero"><Paisajes deporte={deporte} />
          <Titular>{titulo}</Titular>
          <p className="care-event-meta">{bajada}</p>
          <div className="care-glass"><div className="care-calendar care-por-pais">
            {secciones.map((s, i) => (
              <section key={s.titulo ?? i}>{s.titulo && <h2>{s.href ? <a className="care-link" href={s.href}>{s.titulo}</a> : s.titulo}</h2>}<ul className="care-event-list">{s.lista.map((e) => <li key={e.slug}><TarjetaEvento evento={e} /></li>)}</ul></section>
            ))}
            {acciones && <div className="care-more">{acciones}</div>}
          </div></div>
        </div>
        {otros.filter((o) => o.enlaces.length).map((o) => <nav key={o.titulo} className="care-otros-paises" aria-label={o.titulo}>
          <h2>{o.titulo}</h2>
          <ul>{o.enlaces.map((x) => <li key={x.href}><a href={x.href}>{x.nombre} <span>{x.n}</span></a></li>)}</ul>
        </nav>)}
      </main>
      <CareFooter />
    </div>
  );
}
