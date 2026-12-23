import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { esIdAviso } from "@/lib/avisos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { nombrePais } from "@/lib/propuestas";
import { buscarPropuesta } from "@/lib/propuestas-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Revisar competencia", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = esIdAviso(id) ? await buscarPropuesta(id) : null;
  const boton = (texto: string, accion: string, clase = "care-button care-button-secondary") => <form method="post" action={`/api/propuestas/${id}`}><input type="hidden" name="accion" value={accion} /><button className={clase}>{texto}</button></form>;
  const titulo = !p ? "No encontramos esta propuesta" : p.estado === "aprobada" ? "Aprobada" : p.estado === "rechazada" ? "Rechazada" : "Revisar competencia";
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{titulo}</Titular>
        {p && <Escena><div className="care-flight care-aviso-estado">
          <dl className="care-propuesta">
            <div><dt>Competencia</dt><dd>{p.nombre}</dd></div>
            <div><dt>Deporte</dt><dd>{ETIQUETA_CATEGORIA[p.categoria]}</dd></div>
            <div><dt>Fecha</dt><dd>{rangoFechas(p.inicio, p.fin)}</dd></div>
            <div><dt>Lugar</dt><dd>{p.ciudad}, {nombrePais(p.iso)}</dd></div>
            <div><dt>Web oficial</dt><dd><a className="care-link" href={p.url} target="_blank" rel="noopener noreferrer nofollow">{new URL(p.url).hostname}</a></dd></div>
            {p.detalle && <div><dt>Distancias</dt><dd>{p.detalle}</dd></div>}
            <div><dt>La manda</dt><dd>{p.correo}</dd></div>
          </dl>
          {p.estado === "pendiente" ? <>
            <p>Comprueba la fecha y el lugar en la web oficial. Al aprobarla, aparece en el calendario con la próxima actualización diaria.</p>
            <div className="care-invitar">{boton("Aprobar", "aprobar", "care-button")}{boton("Rechazar", "rechazar")}</div>
          </> : <>
            <p>{p.estado === "aprobada" ? "Aparece en el calendario con la próxima actualización diaria." : "No va a aparecer en el calendario."}</p>
            {boton("Deshacer", "deshacer")}
          </>}
        </div></Escena>}
      </main>
      <CareFooter />
    </div>
  );
}
