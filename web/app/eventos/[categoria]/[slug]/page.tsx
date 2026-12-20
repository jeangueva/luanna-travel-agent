import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { Avisame } from "@/components/eventos/Avisame";
import { ContarVisita, EnlaceContado } from "@/components/eventos/Contar";
import { GuiaCarrera } from "@/components/eventos/GuiaCarrera";
import { Guardar } from "@/components/eventos/Guardar";
import { PlanViaje } from "@/components/eventos/PlanViaje";
import { SITE_URL } from "@/lib/config";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO, obtenerEvento } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { hayPrecios } from "@/lib/precios";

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
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article", images: [{ url: `${SITE_URL}/imagen/${e.slug}.png`, width: 1200, height: 630, alt: `${e.nombre}, ${rangoFechas(e.inicio, e.fin)}` }] }, twitter: { card: "summary_large_image" } };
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
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{e.nombre}</Titular>
        <ContarVisita accion="ver" slug={e.slug} />
        <p className="care-event-meta">{rangoFechas(e.inicio, e.fin)} · {e.ciudad}, {e.pais}</p>
        {e.detalle && <p className="care-event-detail">{e.detalle}</p>}
        {!paso && <div className="care-event-cta"><EnlaceContado accion="web" slug={e.slug} className="care-button care-button-secondary" href={e.url} target="_blank" rel="noopener noreferrer">{e.abierta ? "Inscribirme" : "Ver detalles"} <ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (abre otra pestaña)</span></EnlaceContado>{e.inicio > hoy && correoConfigurado() && <Avisame slug={e.slug} abierta={Boolean(e.abierta)} />}<Guardar slug={e.slug} /></div>}
        {paso ? <p className="care-notice">Esta competencia ya pasó.</p> : <Escena><PlanViaje evento={e} hoy={hoy} conPrecios={hayPrecios()} conAvisos={e.inicio > hoy && correoConfigurado()} /></Escena>}
        {!paso && <GuiaCarrera evento={e} />}
      </main>
      <CareFooter />
    </div>
  );
}
