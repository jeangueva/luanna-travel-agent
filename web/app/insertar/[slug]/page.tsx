import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hotel, Plane } from "lucide-react";
import { SITE_URL } from "@/lib/config";
import { calendario, hoyISO } from "@/lib/eventos";
import { rangoFechas } from "@/lib/fechas";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Hoteles y vuelos", robots: { index: false } };

/** Tarjeta para la web del organizador. Sin formularios ni datos: solo abre Luanna en otra pestaña. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, e = (await calendario()).find((x) => x.slug === slug);
  if (!e) notFound();
  const url = `${SITE_URL}/eventos/${e.categoria}/${e.slug}`, fuera = { target: "_blank", rel: "noopener" };
  return (
    <div className="care care-tarjeta-web">
      <strong>{e.nombre}</strong><p>{rangoFechas(e.inicio, e.fin)} · {e.ciudad}</p>
      {e.fin < hoyISO() ? <p>Esta competencia ya pasó.</p> : <div>
        <a className="care-button" href={url} {...fuera}><Hotel size={18} aria-hidden="true" /> Hoteles cerca</a>
        {e.aeropuerto && <a className="care-button care-button-secondary" href={`${url}?ver=vuelos`} {...fuera}><Plane size={18} aria-hidden="true" /> Vuelos</a>}
      </div>}
      <small>Con <a href={SITE_URL} {...fuera}>luanna</a></small>
    </div>
  );
}
