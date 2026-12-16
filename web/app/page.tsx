import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { CareFooter, CareHeader, Questions } from "@/components/care/Shell";
import { Calendario } from "@/components/eventos/Calendario";
import { resumir } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: SITE_URL } };

const pasos = [
  ["Elige tu competencia", "Filtra por deporte, ciudad o país."],
  ["Busca dónde dormir", "Mira en el mapa los alojamientos más cercanos al evento."],
  ["Encuentra tu vuelo", "Dinos desde dónde sales y te llevamos a los vuelos para esas fechas."],
];

export default async function Page() {
  return (
    <div className="care">
      <CareHeader />
      <main id="contenido">
        <section className="care-container care-hero care-hero-short" aria-labelledby="titulo">
          <h1 id="titulo">¿Dónde es tu próxima competencia?</h1>
          <p className="care-hero-lead">Encuéntrala aquí, con hoteles cerca y vuelos a esa ciudad.</p>
        </section>
        <section className="care-container care-home-calendar" aria-labelledby="proximas">
          <h2 id="proximas">Próximas competencias</h2>
          <Calendario eventos={await resumir()} />
        </section>
        <section className="care-container care-section" id="como-funciona" aria-labelledby="como">
          <div className="care-section-head"><h2 id="como">Cómo funciona</h2></div>
          <ol className="care-steps">{pasos.map(([t, x]) => <li key={t}><h3>{t}</h3><p>{x}</p></li>)}</ol>
        </section>
        <section className="care-narrow care-section" aria-labelledby="preguntas">
          <div className="care-section-head"><h2 id="preguntas">Preguntas frecuentes</h2></div>
          <Questions />
          <a className="care-text-link" href="/ayuda">Ver todas las preguntas <ArrowRight size={18} aria-hidden="true" /></a>
        </section>
      </main>
      <CareFooter />
    </div>
  );
}
