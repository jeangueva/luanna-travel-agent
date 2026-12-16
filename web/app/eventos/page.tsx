import type { Metadata } from "next";
import { PaginaCalendario } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Próximas competencias", description: "Running, trail, natación, ciclismo, triatlón y HYROX, con hoteles cerca y vuelos a cada ciudad.", alternates: { canonical: `${SITE_URL}/eventos` } };

export default function Page() {
  return <PaginaCalendario titulo="Próximas competencias" texto="Elige una y organiza tu viaje." />;
}
