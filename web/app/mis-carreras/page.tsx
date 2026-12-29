import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import type { EventoResumen } from "@/components/eventos/TarjetaEvento";
import { Temporada } from "@/components/eventos/Temporada";
import { correoConfigurado } from "@/lib/correo";
import { calendario, hoyISO } from "@/lib/eventos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Mis carreras", description: "Las que vas a correr, cuánto falta y las que ya corriste.", robots: { index: false } };

export default async function Page() {
  const hoy = hoyISO();
  const eventos: EventoResumen[] = (await calendario()).map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, guia, aeropuerto }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, guia, aeropuerto }));
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <Titular>Mis carreras</Titular>
        <Escena><Temporada eventos={eventos} hoy={hoy} conCorreo={correoConfigurado()} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
