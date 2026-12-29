import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader, CONTACTO } from "@/components/care/Shell";
import { Insertar } from "@/components/eventos/Insertar";
import { resumir } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Para organizadores", description: "Agrega tu competencia gratis, muestra hoteles y vuelos en tu web o destácala en el calendario de Luanna.", alternates: { canonical: `${SITE_URL}/organizadores` } };

export default async function Page() {
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Para organizadores</Titular>
        <Escena><div className="care-calendar care-organizar">
          <section><h2>Agrega tu competencia</h2><p>Gratis. La revisamos antes de publicarla.</p><a className="care-button" href="/agregar">Agregar</a></section>
          <section><h2>Hoteles y vuelos en tu web</h2><p>Gratis. Elige tu competencia, copia el código y pégalo en tu página.</p><Insertar eventos={await resumir()} /></section>
          <section><h2>Destaca tu competencia</h2><p>Aparece primero en el calendario o en el correo del mes, siempre con la etiqueta de publicidad. Escríbenos y te contamos fechas y precio.</p><a className="care-button care-button-secondary" href={`mailto:${CONTACTO}?subject=${encodeURIComponent("Quiero destacar mi competencia")}`}>Escribir a {CONTACTO}</a></section>
        </div></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
