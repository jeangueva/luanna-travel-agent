import { CareFooter, CareHeader } from "@/components/care/Shell";
import { calendario, proximos } from "@/lib/eventos";
import type { Categoria } from "@/lib/eventos-types";
import { Calendario } from "./Calendario";
import type { EventoResumen } from "./TarjetaEvento";

/** Lo mínimo que necesita la lista: no se manda al navegador la ubicación ni la fuente. */
export const resumir = async (): Promise<EventoResumen[]> => proximos(await calendario()).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }));

export async function PaginaCalendario({ titulo, texto, deporte }: { titulo: string; texto: string; deporte?: Categoria }) {
  return (
    <div className="care">
      <CareHeader />
      <main id="contenido" className="care-container care-workspace">
        <div className="care-workspace-heading"><h1>{titulo}</h1><p>{texto}</p></div>
        <Calendario eventos={await resumir()} deporteInicial={deporte} />
      </main>
      <CareFooter />
    </div>
  );
}
