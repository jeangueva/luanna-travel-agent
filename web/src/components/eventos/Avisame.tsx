"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, BellRing } from "lucide-react";
import { codigoDe } from "@/lib/aeropuertos";
import { contar, ficha } from "@/lib/clics";
import { CiudadSalida } from "./CiudadSalida";
import { Panel } from "./Panel";

const ORIGEN_GUARDADO = "luanna-origen";

/** Un botón que abre una ventana y pide el correo. Al enviar, los avisos quedan activos y la misma ventana lo dice. */
function VentanaAviso({ boton, titulo, explicacion, hecho, cuerpo, alListo, className = "care-button care-button-secondary", children }: {
  boton: string; titulo: string; explicacion: ReactNode; /** Qué pasa ahora, en el mensaje final. */ hecho?: string;
  cuerpo: () => object; alListo?: () => void; className?: string; children?: ReactNode;
}) {
  const [fase, setFase] = useState<"pedir" | "enviando" | "listo">("pedir");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const campo = useRef<HTMLInputElement>(null), exito = useRef<HTMLDivElement>(null);
  // El formulario desaparece: el foco pasa al mensaje para que también se escuche.
  useEffect(() => { if (fase === "listo") exito.current?.focus(); }, [fase]);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (fase === "enviando") return;
    if (!campo.current?.value.trim() || !campo.current.checkValidity()) { setError("Escribe tu correo completo."); campo.current?.focus(); return; }
    setFase("enviando"); setError("");
    try {
      const r = await fetch("/api/avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo, ...cuerpo(), ficha: await ficha() }) });
      if (!r.ok) throw new Error(String((await r.json().catch(() => ({}))).error ?? ""));
      alListo?.(); setFase("listo");
    } catch (e) { setError((e instanceof Error && !(e instanceof TypeError) && e.message) || "No pudimos guardar tu aviso. Inténtalo en un rato."); setFase("pedir"); }
  }

  return (
    <Panel titulo={fase === "listo" ? "Avisos activados" : titulo} className={className} boton={<><Bell size={18} aria-hidden="true" /> {boton}</>}>
      {(cerrar) => fase === "listo" ? (
        <div className="care-aviso care-aviso-listo" ref={exito} tabIndex={-1} role="status">
          <span className="care-icon-box"><BellRing size={26} aria-hidden="true" /></span>
          <p>Listo. Te escribiremos a <strong>{correo.trim()}</strong>{hecho ? ` ${hecho}` : ""}.</p>
          <p className="care-helper">En cada correo puedes dejar de recibirlos.</p>
          <button type="button" className="care-button" onClick={cerrar}>Entendido</button>
        </div>
      ) : (
        <form className="care-aviso" onSubmit={enviar} noValidate>
          {explicacion}
          <label className="care-field">Tu correo
            <input ref={campo} data-foco type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={254} placeholder="tu@correo.com" value={correo} aria-invalid={Boolean(error)} aria-describedby={error ? "correo-error" : undefined} onChange={(e) => { setCorreo(e.target.value); setError(""); }} />
          </label>
          {children}
          {error && <p id="correo-error" className="care-error" role="alert">{error}</p>}
          <button className="care-button" aria-disabled={fase === "enviando"}>{fase === "enviando" ? "Enviando…" : "Avisarme"}</button>
        </form>
      )}
    </Panel>
  );
}

export function Avisame({ slug, abierta }: { slug: string; abierta: boolean }) {
  return <VentanaAviso boton="Avísame" titulo="Recibe avisos" cuerpo={() => ({ slug })} alListo={() => contar("avisame", slug)}
    explicacion={<p>{abierta ? "Te escribimos si cambia la fecha y cuando convenga reservar." : "Te escribimos cuando abra la inscripción, si cambia la fecha y cuando convenga reservar."}</p>} />;
}

/** Sigue el precio del vuelo desde la ciudad elegida. */
export function AvisameVuelo({ slug, origen, ciudad }: { slug: string; origen: string; ciudad: string }) {
  return <VentanaAviso key={origen} boton="Avísame si baja" titulo="Avísame si baja el vuelo" cuerpo={() => ({ slug, vuelo: true, origen })} alListo={() => contar("avisame", slug)} hecho="si baja"
    className="care-button care-button-secondary care-wide" explicacion={<p>Te escribimos solo si el vuelo desde {ciudad} baja al menos 10 %.</p>} />;
}

/** Guarda lo que se está filtrando y avisa cuando aparezca algo nuevo así. */
export function AvisameNuevas({ filtro, resumen }: { filtro: { deportes: string[]; paises: string[]; meses: number[] }; resumen: string }) {
  const [origen, setOrigen] = useState("");
  useEffect(() => { try { setOrigen(localStorage.getItem(ORIGEN_GUARDADO) ?? ""); } catch { /* Es opcional. */ } }, []);
  return (
    <VentanaAviso key={resumen} boton="Avísame de nuevas así" titulo="Competencias nuevas" cuerpo={() => ({ filtro, origen: codigoDe(origen) })} hecho="cuando aparezca una"
      explicacion={<><p><strong>{resumen}</strong></p><p>Solo si hay algo nuevo, y como máximo un correo cada dos semanas.</p></>}>
      <CiudadSalida valor={origen} onCambio={setOrigen} error="" etiqueta="¿Desde dónde sales? (opcional)" />
    </VentanaAviso>
  );
}
