import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { PaginaCalendario } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";
import { calendario, proximos } from "@/lib/eventos";
import { DESCRIPCION_CATEGORIA, ETIQUETA_CATEGORIA, esCategoria } from "@/lib/eventos-types";

export const revalidate = 3600;
type Props = { params: Promise<{ categoria: string }> };
/** Direcciones de la primera versión del calendario. */
const ANTES: Record<string, string> = { maraton: "running", aguas_abiertas: "natacion" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria: c } = await params;
  if (!esCategoria(c)) return {};
  return { title: `${ETIQUETA_CATEGORIA[c]}: próximas competencias`, description: `${DESCRIPCION_CATEGORIA[c]} Con hoteles cerca y vuelos a cada ciudad.`, alternates: { canonical: `${SITE_URL}/eventos/${c}` }, openGraph: { title: `${ETIQUETA_CATEGORIA[c]}: próximas competencias`, url: `${SITE_URL}/eventos/${c}`, images: [{ url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } };
}

export default async function Page({ params }: Props) {
  const { categoria: c } = await params;
  if (ANTES[c]) permanentRedirect(`/eventos/${ANTES[c]}`);
  if (!esCategoria(c)) notFound();
  // Temporal: la dirección vuelve a servir cuando haya fechas de ese deporte.
  if (!proximos(await calendario(), undefined, c).length) redirect("/");
  return <PaginaCalendario titulo={ETIQUETA_CATEGORIA[c]} bajada="Encuentra hoteles cerca y vuelos a cada sede." deporte={c} />;
}
