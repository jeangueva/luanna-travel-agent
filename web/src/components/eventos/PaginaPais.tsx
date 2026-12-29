import { Titular } from "@/components/care/Escena";
import { Paisajes } from "@/components/care/Paisajes";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import type { Categoria, Evento } from "@/lib/eventos-types";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { nombreMes } from "@/lib/fechas";
import { correoConfigurado } from "@/lib/correo";
import { anios, type PaisConCarreras } from "@/lib/por-pais";
import { AvisameMes } from "./Avisame";
import { ContarVisita } from "./Contar";
import { TarjetaEvento } from "./TarjetaEvento";

/** Una página por deporte y país, para quien busca "trail en Chile". Mes a mes, con enlace a cada carrera. */
export function PaginaPais({ categoria, pais, lista, otros }: { categoria: Categoria; pais: string; lista: Evento[]; otros: PaisConCarreras[] }) {
  const porMes = new Map<string, Evento[]>();
  for (const e of lista) porMes.set(e.inicio.slice(0, 7), [...(porMes.get(e.inicio.slice(0, 7)) ?? []), e]);
  const filtro = `/?${new URLSearchParams({ deporte: categoria, pais })}`;
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <ContarVisita accion="portada" />
        <div className="care-hero"><Paisajes deporte={categoria} />
        <Titular>{`${ETIQUETA_CATEGORIA[categoria]} en ${pais}`}</Titular>
        <p className="care-event-meta">{lista.length === 1 ? "1 competencia" : `${lista.length} competencias`} en {anios(lista)}, con hoteles cerca y vuelos a cada sede.</p>
        <div className="care-glass"><div className="care-calendar care-por-pais">
          {[...porMes].map(([mes, carreras]) => (
            <section key={mes}><h2>{nombreMes(mes)}</h2><ul className="care-event-list">{carreras.map((e) => <li key={e.slug}><TarjetaEvento evento={e} /></li>)}</ul></section>
          ))}
          <div className="care-more"><a className="care-button care-button-secondary" href={filtro}>Ver en el calendario</a>{correoConfigurado() && <AvisameMes iso={lista[0].iso} pais={pais} />}</div>
        </div></div>
        </div>
        {otros.length > 0 && <nav className="care-otros-paises" aria-label={`${ETIQUETA_CATEGORIA[categoria]} en otros países`}>
          <h2>{ETIQUETA_CATEGORIA[categoria]} en otros países</h2>
          <ul>{otros.map((p) => <li key={p.slug}><a href={`/eventos/${categoria}/${p.slug}`}>{p.pais} <span>{p.n}</span></a></li>)}</ul>
        </nav>}
      </main>
      <CareFooter />
    </div>
  );
}
