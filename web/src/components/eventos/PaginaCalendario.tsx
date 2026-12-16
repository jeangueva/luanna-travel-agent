import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { calendario, proximos } from "@/lib/eventos";
import type { Categoria } from "@/lib/eventos-types";
import { Calendario } from "./Calendario";
import type { EventoResumen } from "./TarjetaEvento";

/** Lo mínimo que necesita la lista: no se manda al navegador la ubicación ni la fuente. */
export const resumir = async (): Promise<EventoResumen[]> => proximos(await calendario()).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }));

export async function PaginaCalendario({ titulo, deporte }: { titulo: string; deporte?: Categoria }) {
  return (
    <div className="care">
      <CareHeader />
      <main id="contenido" className="care-home">
        <Titular>{titulo}</Titular>
        <Escena><Calendario eventos={await resumir()} deporteInicial={deporte} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
