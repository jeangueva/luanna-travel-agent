import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { metasDe } from "@/lib/entrenamiento";
import { calendario, proximos } from "@/lib/eventos";
import { GUIAS } from "@/lib/guias";
import { MIN_CIUDAD, MIN_MES, ciudades, meses } from "@/lib/lugares";
import { paisesDe } from "@/lib/por-pais";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const eventos = proximos(await calendario());
  // Los deportes sin fechas no se anuncian a los buscadores hasta que tengan alguna.
  const deportes = [...new Set(eventos.map((e) => e.categoria))];
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    ...deportes.map((c) => ({ url: `${SITE_URL}/eventos/${c}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...deportes.flatMap((c) => paisesDe(eventos, c).map((p) => ({ url: `${SITE_URL}/eventos/${c}/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.6 }))),
    ...[...meses(eventos).filter((m) => m.lista.length >= MIN_MES).map((m) => `carreras/${m.slug}`), ...ciudades(eventos).filter((c) => c.lista.length >= MIN_CIUDAD).map((c) => `carreras/${c.slug}`), ...deportes.flatMap((c) => meses(eventos, c).filter((m) => m.lista.length >= MIN_MES).map((m) => `eventos/${c}/${m.slug}`))].map((p) => ({ url: `${SITE_URL}/${p}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...eventos.map((e) => ({ url: `${SITE_URL}/eventos/${e.categoria}/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...eventos.filter((e) => metasDe(e.categoria).length).map((e) => ({ url: `${SITE_URL}/entrenar/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...["carreras", "guias", ...deportes.filter((c) => GUIAS[c]).map((c) => `guias/${c}`), "organizadores", "viajar-con-bici", "agregar", "ayuda", "privacidad", "terminos"].map((p) => ({ url: `${SITE_URL}/${p}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
