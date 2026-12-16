import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { calendario, proximos } from "@/lib/eventos";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const eventos = proximos(await calendario());
  // Los deportes sin fechas no se anuncian a los buscadores hasta que tengan alguna.
  const deportes = [...new Set(eventos.map((e) => e.categoria))];
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/eventos`, changeFrequency: "daily", priority: 0.9 },
    ...deportes.map((c) => ({ url: `${SITE_URL}/eventos/${c}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...eventos.map((e) => ({ url: `${SITE_URL}/eventos/${e.categoria}/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...["ayuda", "privacidad", "terminos"].map((p) => ({ url: `${SITE_URL}/${p}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
