import { Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { correoConfigurado } from "@/lib/correo";
import { calendario, proximos } from "@/lib/eventos";
import type { Categoria } from "@/lib/eventos-types";
import { Calendario } from "./Calendario";
import { ContarVisita } from "./Contar";
import type { EventoResumen } from "./TarjetaEvento";

/** Lo mínimo que necesita la lista: no se manda al navegador la ubicación ni la fuente. */
export const resumir = async (): Promise<EventoResumen[]> => proximos(await calendario()).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }));

export async function PaginaCalendario({ titulo, bajada, deporte }: { titulo: string; bajada?: string; deporte?: Categoria }) {
  return (
    <div className="care">
      <CareHeader temporada />
      <main id="contenido" className="care-home">
        <Titular>{titulo}</Titular>
        {bajada && <p className="care-event-meta">{bajada}</p>}
        <ContarVisita accion="portada" />
        <Calendario eventos={await resumir()} deporteInicial={deporte} conAvisos={correoConfigurado()} />
      </main>
      <CareFooter />
    </div>
  );
}
