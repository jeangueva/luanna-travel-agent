import type { Categoria, Evento } from "@/lib/eventos-types";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { correoConfigurado } from "@/lib/correo";
import { meses } from "@/lib/lugares";
import { anios, type PaisConCarreras } from "@/lib/por-pais";
import { AvisameMes } from "./Avisame";
import { PaginaLista } from "./PaginaLista";

/** Una página por deporte y país, para quien busca "trail en Chile". Mes a mes, con enlace a cada carrera. */
export function PaginaPais({ categoria, pais, lista, otros }: { categoria: Categoria; pais: string; lista: Evento[]; otros: PaisConCarreras[] }) {
  return <PaginaLista
    titulo={`${ETIQUETA_CATEGORIA[categoria]} en ${pais}`} deporte={categoria}
    bajada={`${lista.length === 1 ? "1 competencia" : `${lista.length} competencias`} en ${anios(lista)}, con hoteles cerca y vuelos a cada sede.`}
    secciones={meses(lista).map((m) => ({ titulo: m.nombre, lista: m.lista }))}
    acciones={<><a className="care-button care-button-secondary" href={`/?${new URLSearchParams({ deporte: categoria, pais })}`}>Ver en el calendario</a>{correoConfigurado() && <AvisameMes iso={lista[0].iso} pais={pais} />}</>}
    otros={[{ titulo: `${ETIQUETA_CATEGORIA[categoria]} en otros países`, enlaces: otros.map((p) => ({ href: `/eventos/${categoria}/${p.slug}`, nombre: p.pais, n: p.n })) }]}
  />;
}
