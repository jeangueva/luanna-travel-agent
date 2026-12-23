import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { AgregarCompetencia } from "@/components/eventos/AgregarCompetencia";
import { SITE_URL } from "@/lib/config";
import { hoyISO } from "@/lib/eventos";

export const metadata: Metadata = { title: "Agrega tu competencia", description: "¿Organizas una carrera, travesía, granfondo o triatlón? Súmala gratis al calendario de Luanna.", alternates: { canonical: `${SITE_URL}/agregar` } };

export default function Page() {
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Agrega tu competencia</Titular>
        <p className="care-event-meta">Es gratis. La revisamos antes de publicarla.</p>
        <Escena><AgregarCompetencia hoy={hoyISO()} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
