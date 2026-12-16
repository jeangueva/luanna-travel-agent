import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { PlanViaje } from "@/components/eventos/PlanViaje";
import { SITE_URL } from "@/lib/config";
import { calendario, hoyISO, obtenerEvento } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";

export const revalidate = 3600;
type Props = { params: Promise<{ categoria: string; slug: string }> };

async function cargar({ params }: Props) {
  const { categoria, slug } = await params;
  return obtenerEvento(await calendario(), categoria, slug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const e = await cargar(props);
  if (!e) return { title: "Competencia no encontrada" };
  const title = `${e.nombre} ${e.inicio.slice(0, 4)}: hoteles cerca y vuelos`;
  const description = `${e.nombre}, ${rangoFechas(e.inicio, e.fin)} en ${e.ciudad}, ${e.pais}. Encuentra dónde dormir cerca y cómo llegar.`;
  const url = `${SITE_URL}/eventos/${e.categoria}/${e.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article" } };
}

export default async function Page(props: Props) {
  const e = await cargar(props);
  if (!e) notFound();
  const hoy = hoyISO(), paso = e.fin < hoy;
  const datos = {
    "@context": "https://schema.org", "@type": "SportsEvent", name: e.nombre, startDate: e.inicio, endDate: e.fin, sport: ETIQUETA_CATEGORIA[e.categoria],
    eventStatus: "https://schema.org/EventScheduled", url: e.url,
    location: { "@type": "Place", name: `${e.ciudad}, ${e.pais}`, address: { "@type": "PostalAddress", addressLocality: e.ciudad, addressCountry: e.iso } },
  };
  return (
    <div className="care">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />
      <CareHeader />
      <main id="contenido" className="care-event-page">
        <a className="care-text-link care-back" href="/"><ArrowLeft size={18} aria-hidden="true" /> Competencias</a>
        <h1>{e.nombre}</h1>
        <p className="care-event-meta">{rangoFechas(e.inicio, e.fin)} · {e.ciudad}, {e.pais} · <a className="care-inline-link" href={e.url} target="_blank" rel="noopener noreferrer">Web oficial<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (abre otra pestaña)</span></a></p>
        {paso ? <p className="care-notice">Esta competencia ya pasó.</p> : <PlanViaje evento={e} hoy={hoy} />}
      </main>
      <CareFooter />
    </div>
  );
}
