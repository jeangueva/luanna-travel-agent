import type { Metadata } from "next";
import { ArrowRight, Bike } from "lucide-react";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { IconoDeporte } from "@/components/eventos/IconoDeporte";
import { SITE_URL } from "@/lib/config";
import { calendario, proximos } from "@/lib/eventos";
import { CATEGORIAS } from "@/lib/eventos-types";
import { GUIAS } from "@/lib/guias";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Guías para viajar a competir", description: "Qué llevar a una carrera de calle, un trail, una travesía, un granfondo, un triatlón o un HYROX, y cómo viajar con la bici.", alternates: { canonical: `${SITE_URL}/guias` } };

export default async function Page() {
  const eventos = proximos(await calendario()), con = CATEGORIAS.filter((c) => GUIAS[c] && eventos.some((e) => e.categoria === c));
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Guías</Titular>
        <Escena><div className="care-calendar"><ul className="care-filas">
          {con.map((c) => <li key={c}><a href={`/guias/${c}`}><IconoDeporte deporte={c} size={24} /><span><strong>{GUIAS[c]!.titulo}</strong><small>{GUIAS[c]!.bajada}</small></span><ArrowRight size={18} aria-hidden="true" /></a></li>)}
          <li><a href="/viajar-con-bici"><Bike size={24} aria-hidden="true" /><span><strong>Viajar con la bici</strong><small>Cuánto cobra cada aerolínea y cómo embalarla.</small></span><ArrowRight size={18} aria-hidden="true" /></a></li>
        </ul></div></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
