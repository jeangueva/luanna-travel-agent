import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { Comparar, type ParaComparar } from "@/components/eventos/Comparar";
import { calendario, hoyISO } from "@/lib/eventos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Comparar carreras", description: "Fecha, clima, altitud, hotel y aeropuerto de tus carreras, lado a lado.", robots: { index: false } };

export default async function Page() {
  const hoy = hoyISO();
  const eventos: ParaComparar[] = (await calendario()).filter((e) => e.fin >= hoy)
    .map(({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, aeropuerto, detalle, abierta, guia }) => ({ slug, nombre, categoria, inicio, fin, ciudad, pais, iso, aeropuerto, detalle, abierta, guia }));
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <Titular>Comparar carreras</Titular>
        <Escena><Comparar eventos={eventos} /></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
