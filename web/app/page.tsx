import type { Metadata } from "next";
import { PaginaCalendario } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
const IMAGEN = { url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630, alt: "Luanna: viaja a tu próxima competencia" };
export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
  openGraph: { title: "Viaja a tu próxima competencia", description: "Encuentra hoteles cerca y vuelos a cada sede.", url: SITE_URL, images: [IMAGEN] },
  twitter: { card: "summary_large_image" },
};

export default function Page() {
  return <PaginaCalendario titulo="Viaja a tu próxima competencia" bajada="Encuentra hoteles cerca y vuelos a cada sede." />;
}
