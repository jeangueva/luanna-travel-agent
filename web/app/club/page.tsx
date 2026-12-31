import type { Metadata } from "next";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { Club } from "@/components/eventos/Club";
import { resumir } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
// El nombre va en el enlace y lo escribe cualquiera: ni en los buscadores ni en la vista previa.
export const metadata: Metadata = { title: "Carreras del club", description: "Mira las carreras del grupo y guarda las que vas a correr.", robots: { index: false }, openGraph: { title: "¿Corremos juntos?", description: "Mira las carreras del grupo y guarda las que vas a correr.", images: [{ url: `${SITE_URL}/imagen/luanna.png`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } };

export default async function Page() {
  return <div className="care"><CareHeader temporada /><main id="contenido" className="care-home"><Club eventos={await resumir()} /></main><CareFooter /></div>;
}
