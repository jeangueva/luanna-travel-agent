import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Titular } from "@/components/care/Escena";
import { Paisajes } from "@/components/care/Paisajes";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { AlCalendario } from "@/components/eventos/AlCalendario";
import { Avisame } from "@/components/eventos/Avisame";
import { ContarVisita, EnlaceContado } from "@/components/eventos/Contar";
import { GuiaCarrera } from "@/components/eventos/GuiaCarrera";
import { Guardar } from "@/components/eventos/Guardar";
import { Notas } from "@/components/eventos/Notas";
import { PaginaLista } from "@/components/eventos/PaginaLista";
import { PaginaPais } from "@/components/eventos/PaginaPais";
import { Parecidas } from "@/components/eventos/Parecidas";
import { PlanViaje } from "@/components/eventos/PlanViaje";
import { SITE_URL } from "@/lib/config";
import { resumenNotas } from "@/lib/cuenta-store";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO, obtenerEvento, proximos } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA, esCategoria } from "@/lib/eventos-types";
import { MIN_MES, esSlugMes, mesEnFrase, meses } from "@/lib/lugares";
import { pronosticoDe } from "@/lib/pronostico";
import { anios, carrerasEn, paisesDe } from "@/lib/por-pais";
import { serieDe } from "@/lib/notas";
import { parecidas } from "@/lib/parecidas";
import { rangoFechas } from "@/lib/fechas";
import { hayPrecios } from "@/lib/precios";

export const revalidate = 3600;
type Props = { params: Promise<{ categoria: string; slug: string }> };

async function cargar({ params }: Props) {
  const { categoria, slug } = await params;
  return obtenerEvento(await calendario(), categoria, slug);
}
/** /eventos/trail/chile: la misma dirección sirve para un país cuando no es una competencia. */
async function cargarPais({ params }: Props) {
  const { categoria, slug } = await params;
  if (!esCategoria(categoria)) return null;
  const prox = proximos(await calendario()), en = carrerasEn(prox, categoria, slug);
  return en && { categoria, ...en, otros: paisesDe(prox, categoria).filter((p) => p.slug !== slug) };
}

/** /eventos/running/marzo-2027: un deporte en un mes. */
async function cargarMes({ params }: Props) {
  const { categoria, slug } = await params;
  if (!esCategoria(categoria) || !esSlugMes(slug)) return null;
  const todos = meses(proximos(await calendario()), categoria);
  return { categoria, m: todos.find((x) => x.slug === slug), otros: todos.filter((x) => x.slug !== slug) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const e = await cargar(props);
  if (!e) {
    const mes = await cargarMes(props);
    if (mes?.m) {
      const title = `${ETIQUETA_CATEGORIA[mes.categoria]} en ${mesEnFrase(mes.m.nombre)}: carreras`, n = mes.m.lista.length, url = `${SITE_URL}/eventos/${mes.categoria}/${mes.m.slug}`;
      const description = `${n === 1 ? "1 competencia" : `${n} competencias`} de ${ETIQUETA_CATEGORIA[mes.categoria].toLowerCase()} en ${mesEnFrase(mes.m.nombre)}, con fechas, hoteles cerca y vuelos a cada sede.`;
      return { title, description, alternates: { canonical: url }, ...(n < MIN_MES && { robots: { index: false } }), openGraph: { title, description, url, images: [{ url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } };
    }
    const p = await cargarPais(props);
    if (!p) return { title: "Competencia no encontrada" };
    const title = `${ETIQUETA_CATEGORIA[p.categoria]} en ${p.pais} ${anios(p.lista)}: calendario`;
    const description = `${p.lista.length === 1 ? "La próxima competencia" : `Las ${p.lista.length} próximas competencias`} de ${ETIQUETA_CATEGORIA[p.categoria].toLowerCase()} en ${p.pais}, con fechas, hoteles cerca y vuelos a cada sede.`;
    const url = `${SITE_URL}/eventos/${p.categoria}/${(await props.params).slug}`;
    return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images: [{ url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } };
  }
  const title = `${e.nombre} ${e.inicio.slice(0, 4)}: hoteles cerca y vuelos`;
  const description = `${e.nombre}, ${rangoFechas(e.inicio, e.fin)} en ${e.ciudad}, ${e.pais}. Encuentra dónde dormir cerca y cómo llegar.`;
  const url = `${SITE_URL}/eventos/${e.categoria}/${e.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article", images: [{ url: `${SITE_URL}/imagen/${e.slug}.png`, width: 1200, height: 630, alt: `${e.nombre}, ${rangoFechas(e.inicio, e.fin)}` }] }, twitter: { card: "summary_large_image" } };
}

export default async function Page(props: Props) {
  const e = await cargar(props);
  if (!e) {
    const mes = await cargarMes(props);
    if (mes) {
      if (!mes.m) redirect(`/eventos/${mes.categoria}`);
      const n = mes.m.lista.length;
      return <PaginaLista titulo={`${ETIQUETA_CATEGORIA[mes.categoria]} en ${mesEnFrase(mes.m.nombre)}`} deporte={mes.categoria} bajada={`${n === 1 ? "1 competencia" : `${n} competencias`}, con hoteles cerca y vuelos a cada sede.`} secciones={[{ lista: mes.m.lista }]}
        otros={[{ titulo: "Otros meses", enlaces: mes.otros.map((o) => ({ href: `/eventos/${mes.categoria}/${o.slug}`, nombre: o.nombre, n: o.lista.length })) }]} />;
    }
    const p = await cargarPais(props);
    if (!p) notFound();
    return <PaginaPais {...p} />;
  }
  const hoy = hoyISO(), paso = e.fin < hoy;
  // Sin la base, la página sigue funcionando sin calificaciones.
  const notas = await resumenNotas(serieDe(e.slug)).catch(() => null);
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
        <ContarVisita accion="ver" slug={e.slug} />
        <div className="care-hero" data-corto={paso || undefined}><Paisajes deporte={e.categoria} />
        <Titular>{e.nombre}</Titular>
        <p className="care-event-meta">{rangoFechas(e.inicio, e.fin)} · {e.ciudad}, {e.pais}</p>
        {e.detalle && <p className="care-event-detail">{e.detalle}</p>}
        {!paso && <div className="care-event-cta"><EnlaceContado accion="web" slug={e.slug} className="care-button care-button-secondary" href={e.url} target="_blank" rel="noopener noreferrer">{e.abierta ? "Inscribirme" : "Ver detalles"} <ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (abre otra pestaña)</span></EnlaceContado>{e.inicio > hoy && correoConfigurado() && <Avisame slug={e.slug} abierta={Boolean(e.abierta)} />}<AlCalendario evento={e} /><Guardar slug={e.slug} /></div>}
        {paso ? <p className="care-notice">Esta competencia ya pasó.</p> : <div className="care-glass"><PlanViaje evento={e} hoy={hoy} conPrecios={hayPrecios()} conAvisos={e.inicio > hoy && correoConfigurado()} /></div>}
        </div>
        {!paso && <GuiaCarrera evento={e} pronostico={await pronosticoDe(e, hoy)} />}
        <Notas slug={e.slug} nombre={e.nombre} paso={paso} resumen={notas} conCorreo={correoConfigurado()} />
        <Parecidas lista={parecidas(e, await calendario(), hoy)} />
      </main>
      <CareFooter />
    </div>
  );
}
