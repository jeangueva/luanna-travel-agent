import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { PlanEntrenar } from "@/components/eventos/PlanEntrenar";
import { SITE_URL } from "@/lib/config";
import { metasDe } from "@/lib/entrenamiento";
import { calendario, hoyISO } from "@/lib/eventos";
import { rangoFechas } from "@/lib/fechas";

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };
async function cargar({ params }: Props) {
  const { slug } = await params, e = (await calendario()).find((x) => x.slug === slug);
  return e && e.inicio > hoyISO() && metasDe(e.categoria).length ? e : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const e = await cargar(props);
  if (!e) return { title: "Plan no encontrado" };
  return { title: `Plan de entrenamiento para ${e.nombre} ${e.inicio.slice(0, 4)}`, description: `Semana a semana hasta ${e.nombre}, para quien empieza y para quien ya corre. Gratis y listo para tu calendario.`, alternates: { canonical: `${SITE_URL}/entrenar/${e.slug}` } };
}

export default async function Page(props: Props) {
  const e = await cargar(props);
  if (!e) notFound();
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Tu plan de entrenamiento</Titular>
        <p className="care-event-meta"><a href={`/eventos/${e.categoria}/${e.slug}`}>{e.nombre}</a> · {rangoFechas(e.inicio, e.fin)}</p>
        <Escena><PlanEntrenar slug={e.slug} nombre={e.nombre} inicio={e.inicio} hoy={hoyISO()} metas={metasDe(e.categoria, e.detalle)} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
