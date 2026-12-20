import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { esIdAviso } from "@/lib/avisos";
import { buscarAviso } from "@/lib/avisos-store";
import { calendario } from "@/lib/eventos";
import { rangoFechas } from "@/lib/fechas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tus avisos", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Confirmar y darse de baja piden un toque: los filtros de correo abren los enlaces solos. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aviso = esIdAviso(id) ? await buscarAviso(id) : null;
  const e = aviso && (await calendario()).find((x) => x.slug === aviso.slug);
  const boton = (accion: string, texto: string, clase = "") => <form method="post" action={`/api/avisos/${id}`}><input type="hidden" name="accion" value={accion} /><button className={`care-button ${clase}`}>{texto}</button></form>;
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{!aviso ? "No tienes avisos aquí" : aviso.confirmado ? "Avisos activados" : "Confirma tus avisos"}</Titular>
        {e && <p className="care-event-meta">{e.nombre} · {rangoFechas(e.inicio, e.fin)} · {e.ciudad}</p>}
        <Escena><div className="care-flight care-aviso-estado">
          {!aviso && <><p>No te enviaremos más correos. Puedes activar avisos desde cualquier competencia.</p><a className="care-button" href="/">Ver competencias</a></>}
          {aviso && !aviso.confirmado && <><p>Te escribiremos solo si abre la inscripción, si cambia la fecha o cuando convenga reservar.</p>{boton("confirmar", "Confirmar")}</>}
          {aviso?.confirmado && <><p>Te escribiremos solo si abre la inscripción, si cambia la fecha o cuando convenga reservar.</p>{e && <a className="care-button" href={`/eventos/${e.categoria}/${e.slug}`}>Ver hoteles y vuelos</a>}{boton("baja", "Dejar de recibir avisos", "care-button-secondary")}</>}
        </div></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
