import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import type { EventoResumen } from "@/components/eventos/TarjetaEvento";
import { Temporada } from "@/components/eventos/Temporada";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO } from "@/lib/eventos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Mi temporada", description: "Tus carreras del año y cuánto falta para cada una.", robots: { index: false } };

export default async function Page() {
  const hoy = hoyISO();
  const eventos: EventoResumen[] = (await calendario()).filter((e) => e.fin >= hoy).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso }));
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <Titular>Mi temporada</Titular>
        <Escena><Temporada eventos={eventos} conCorreo={correoConfigurado()} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
