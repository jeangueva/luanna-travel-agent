import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { ContarVisita } from "@/components/eventos/Contar";
import { Preparar } from "@/components/eventos/Preparar";
import { metasDe } from "@/lib/entrenamiento";
import { calendario, hoyISO } from "@/lib/eventos";
import { diasFaltantes, rangoFechas } from "@/lib/fechas";
import { pronosticoDe } from "@/lib/pronostico";
import { candidatas } from "@/lib/preparacion";
import { conPronostico } from "@/lib/pronostico-tipos";

export const revalidate = 3600;
// La página que se busca es la de la carrera; esta es para quien ya decidió ir.
export const metadata: Metadata = { title: "Prepara tu carrera", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, hoy = hoyISO(), todos = await calendario(), e = todos.find((x) => x.slug === slug && x.fin >= hoy);
  if (!e) notFound();
  const faltan = diasFaltantes(e.inicio), pronostico = await pronosticoDe(e, hoy);
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Prepara tu carrera</Titular>
        <ContarVisita accion="preparar" slug={e.slug} />
        <p className="care-event-meta"><a href={`/eventos/${e.categoria}/${e.slug}`}>{e.nombre}</a> · {rangoFechas(e.inicio, e.fin)}</p>
        <Escena><Preparar hoy={hoy} previas={candidatas(e, todos, hoy)} evento={conPronostico(e, pronostico)} conClima={Boolean(pronostico)} inicial={faltan > 30 ? "entreno" : faltan > 3 ? "equipaje" : "viaje"} conPlan={e.inicio > hoy && metasDe(e.categoria).length > 0} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
