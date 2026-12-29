import { Titular } from "@/components/care/Escena";
import { Paisajes } from "@/components/care/Paisajes";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO, proximos } from "@/lib/eventos";
import { GUIAS } from "@/lib/guias";
import { ETIQUETA_CATEGORIA, type Categoria } from "@/lib/eventos-types";
import { destacadaDe } from "@/lib/patrocinios";
import { paisesDe } from "@/lib/por-pais";
import { Calendario } from "./Calendario";
import { ContarVisita } from "./Contar";
import type { EventoResumen } from "./TarjetaEvento";

/** Lo mínimo que necesita la lista. La ubicación va redondeada (~1 km), solo para "Cerca de ti". */
export const resumir = async (): Promise<EventoResumen[]> => proximos(await calendario()).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, lat, lng }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, lat: +lat.toFixed(2), lng: +lng.toFixed(2) }));

export async function PaginaCalendario({ titulo, bajada, deporte }: { titulo: string; bajada?: string; deporte?: Categoria }) {
  return (
    <div className="care">
      <CareHeader temporada />
      <main id="contenido" className="care-home">
        <ContarVisita accion="portada" />
        <Calendario eventos={await resumir()} cabecera={<><Paisajes /><Titular>{titulo}</Titular>{bajada && <p className="care-event-meta">{bajada}</p>}</>} destacada={destacadaDe(await calendario(), hoyISO(), deporte)} deporteInicial={deporte} conAvisos={correoConfigurado()} />
        {deporte && <nav className="care-otros-paises" aria-label={`${ETIQUETA_CATEGORIA[deporte]} por país`}>
          <h2>{ETIQUETA_CATEGORIA[deporte]} por país</h2>
          <ul>{paisesDe(proximos(await calendario()), deporte).map((p) => <li key={p.slug}><a href={`/eventos/${deporte}/${p.slug}`}>{p.pais} <span>{p.n}</span></a></li>)}</ul>
        </nav>}
        {deporte && GUIAS[deporte] && <p className="care-guia-enlace"><a className="care-link" href={`/guias/${deporte}`}>{GUIAS[deporte].titulo}</a></p>}
      </main>
      <CareFooter />
    </div>
  );
}
