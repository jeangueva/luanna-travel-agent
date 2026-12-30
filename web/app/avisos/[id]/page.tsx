import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { esIdAviso } from "@/lib/avisos";
import { buscarAviso } from "@/lib/avisos-store";
import { describir } from "@/lib/busquedas";
import { calendario } from "@/lib/eventos";
import { rangoFechas } from "@/lib/fechas";
import { ORIGENES } from "@/lib/origenes";
import { nombrePais } from "@/lib/propuestas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tus avisos", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Los cambios piden un toque: los filtros de correo abren los enlaces solos. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aviso = esIdAviso(id) ? await buscarAviso(id) : null;
  const e = aviso && "slug" in aviso ? (await calendario()).find((x) => x.slug === aviso.slug) : null;
  const ciudad = aviso && "origen" in aviso ? ORIGENES.get(aviso.origen)?.ciudad : undefined;
  const boton = (texto: string, campos: Record<string, string> = {}, clase = "care-button care-button-secondary") => <form method="post" action={`/api/avisos/${id}`}>{Object.entries(campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className={clase}>{texto}</button></form>;
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{!aviso ? "No tienes avisos aquí" : aviso.tipo === "busqueda" ? (aviso.pausada ? "Avisos en pausa" : "Lo que sigues") : aviso.tipo === "temporada" ? "Mis carreras" : aviso.tipo === "mensual" ? `Cada mes: ${nombrePais(aviso.iso)}` : "Avisos activados"}</Titular>
        {e && <p className="care-event-meta">{e.nombre} · {rangoFechas(e.inicio, e.fin)} · {e.ciudad}</p>}
        <Escena><div className="care-flight care-aviso-estado">
          {!aviso && <><p>No te enviaremos más correos. Puedes activar avisos desde cualquier competencia.</p><a className="care-button" href="/">Ver competencias</a></>}
          {aviso?.tipo === "busqueda" && <>
            <ul className="care-sigues">{aviso.filtros.map((f) => <li key={JSON.stringify(f)}><span>{describir(f)}</span>{boton("Quitar", { accion: "quitar", filtro: JSON.stringify(f) }, "care-text-link")}</li>)}</ul>
            <p>{aviso.pausada ? "Ahora no te escribimos. Puedes volver cuando quieras." : `Te escribimos solo si hay competencias nuevas, como máximo cada dos semanas${ciudad ? `, con vuelos desde ${ciudad} cuando tengamos el precio` : ""}.`}</p>
            <a className="care-button" href="/">Seguir algo más</a>
            {aviso.pausada ? boton("Volver a recibir avisos", { accion: "seguir" }) : boton("Pausar", { accion: "pausar" })}
            {boton("Dejar de recibir avisos", {}, "care-text-link")}
          </>}
          {aviso?.tipo === "temporada" && <>
            <p>Guardamos tu correo y {aviso.n === 1 ? "1 carrera" : `${aviso.n} carreras`} para mostrarlas en tus equipos. Si las borras de Luanna, cada equipo se queda con su propia lista.</p>
            {boton("Borrar de Luanna")}
          </>}
          {aviso?.tipo === "mensual" && <>
            <p>Un correo la primera semana de cada mes, solo si hay competencias.</p>
            {boton("Dejar de recibirlo")}
          </>}
          {aviso && "slug" in aviso && <>
            <p>{aviso.tipo === "vuelo" ? `Te escribiremos solo si baja el vuelo${ciudad ? ` desde ${ciudad}` : ""}.` : "Te escribiremos solo si abre la inscripción, si cambia la fecha, cuando convenga reservar y al terminar la carrera."}</p>
            {e && <a className="care-button" href={`/eventos/${e.categoria}/${e.slug}`}>Ver hoteles y vuelos</a>}
            {boton("Dejar de recibir avisos")}
          </>}
        </div></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
