import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PaginaLista } from "@/components/eventos/PaginaLista";
import { SITE_URL } from "@/lib/config";
import { calendario, proximos } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { MIN_CIUDAD, MIN_MES, ciudades, esSlugMes, mesEnFrase, meses, porDeporte, principal } from "@/lib/lugares";
import { anios } from "@/lib/por-pais";

export const revalidate = 3600;
type Props = { params: Promise<{ lugar: string }> };

/** /carreras/lima-peru o /carreras/marzo-2027. */
async function cargar({ params }: Props) {
  const { lugar } = await params, prox = proximos(await calendario()), esMes = esSlugMes(lugar);
  const todos = esMes ? meses(prox) : ciudades(prox), g = todos.find((x) => x.slug === lugar);
  return { esMes, g, prox, otros: todos.filter((x) => x.slug !== lugar && (esMes || x.lista.length >= MIN_CIUDAD)) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { g, esMes } = await cargar(props);
  if (!g) return { title: "Carreras" };
  const n = g.lista.length === 1 ? "1 competencia" : `${g.lista.length} competencias`;
  const title = esMes ? `Carreras en ${mesEnFrase(g.nombre)}` : `Carreras en ${g.nombre}, ${g.lista[0].pais} ${anios(g.lista)}`;
  const description = `${n} ${esMes ? `en ${mesEnFrase(g.nombre)}` : `en ${g.nombre}`}: ${porDeporte(g.lista).map((d) => ETIQUETA_CATEGORIA[d.c]).join(", ")}. Con fechas, hoteles cerca y vuelos.`;
  const url = `${SITE_URL}/carreras/${g.slug}`;
  return { title, description, alternates: { canonical: url }, ...(g.lista.length < (esMes ? MIN_MES : MIN_CIUDAD) && { robots: { index: false } }), openGraph: { title, description, url, images: [{ url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } };
}

export default async function Page(props: Props) {
  const { g, esMes, prox, otros } = await cargar(props);
  // Un mes que ya pasó no es un error: lleva a los que vienen.
  if (!g) { if (esMes) redirect("/carreras"); notFound(); }
  const n = g.lista.length === 1 ? "1 competencia" : `${g.lista.length} competencias`;
  return <PaginaLista
    titulo={`Carreras en ${esMes ? mesEnFrase(g.nombre) : g.nombre}`} deporte={principal(g.lista)}
    bajada={`${n}${esMes ? "" : ` en ${g.lista[0].pais}`}, con hoteles cerca y vuelos a cada sede.`}
    secciones={esMes ? porDeporte(g.lista).map((d) => ({ titulo: ETIQUETA_CATEGORIA[d.c], lista: d.lista, href: (meses(prox, d.c).find((m) => m.slug === g.slug)?.lista.length ?? 0) >= MIN_MES ? `/eventos/${d.c}/${g.slug}` : undefined })) : [{ lista: g.lista }]}
    otros={[{ titulo: esMes ? "Otros meses" : "Otras ciudades", enlaces: otros.map((o) => ({ href: `/carreras/${o.slug}`, nombre: o.nombre, n: o.lista.length })) }]}
  />;
}
