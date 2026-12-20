"use client";
import { useEffect, useRef, useState } from "react";
import { Bell, MailCheck } from "lucide-react";
import { contar, ficha } from "@/lib/clics";
import { Panel } from "./Panel";

/** Un botón que abre una ventana con un solo campo. Al enviar, la misma ventana confirma. */
export function Avisame({ slug, abierta }: { slug: string; abierta: boolean }) {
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
      const r = await fetch("/api/avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo, slug, ficha: await ficha() }) });
      if (!r.ok) throw new Error(String((await r.json().catch(() => ({}))).error ?? ""));
      contar("avisame", slug); setFase("listo");
    } catch (e) { setError((e instanceof Error && !(e instanceof TypeError) && e.message) || "No pudimos guardar tu aviso. Inténtalo en un rato."); setFase("pedir"); }
  }

  return (
    <Panel titulo={fase === "listo" ? "Revisa tu correo" : "Recibe avisos"} className="care-button care-button-secondary" boton={<><Bell size={18} aria-hidden="true" /> Avísame</>}>
      {(cerrar) => fase === "listo" ? (
        <div className="care-aviso care-aviso-listo" ref={exito} tabIndex={-1} role="status">
          <span className="care-icon-box"><MailCheck size={26} aria-hidden="true" /></span>
          <p>Enviamos un enlace a <strong>{correo.trim()}</strong>. Ábrelo para activar tus avisos.</p>
          <p className="care-helper">¿No llega? Mira en spam.</p>
          <button type="button" className="care-button" onClick={cerrar}>Entendido</button>
          <button type="button" className="care-button care-button-secondary" onClick={() => setFase("pedir")}>Usar otro correo</button>
        </div>
      ) : (
        <form className="care-aviso" onSubmit={enviar} noValidate>
          <p>{abierta ? "Te escribimos si cambia la fecha y cuando convenga reservar." : "Te escribimos cuando abra la inscripción, si cambia la fecha y cuando convenga reservar."}</p>
          <label className="care-field">Tu correo
            <input ref={campo} data-foco type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={254} placeholder="tu@correo.com" value={correo} aria-invalid={Boolean(error)} aria-describedby={error ? "correo-error" : undefined} onChange={(e) => { setCorreo(e.target.value); setError(""); }} />
          </label>
          {error && <p id="correo-error" className="care-error" role="alert">{error}</p>}
          <button className="care-button" aria-disabled={fase === "enviando"}>{fase === "enviando" ? "Enviando…" : "Avisarme"}</button>
        </form>
      )}
    </Panel>
  );
}
