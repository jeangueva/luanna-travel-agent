"use client";
import { useEffect, useRef, useState } from "react";
import { Bell, Check } from "lucide-react";
import { contar, ficha } from "@/lib/clics";

/** Un botón que se abre en un solo campo. Sin cuenta ni contraseña. */
export function Avisame({ slug, abierta }: { slug: string; abierta: boolean }) {
  const [fase, setFase] = useState<"cerrado" | "abierto" | "enviando" | "listo">("cerrado");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const visible = fase === "abierto" || fase === "enviando";
  useEffect(() => { if (fase === "abierto") campo.current?.focus(); }, [fase]);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!campo.current?.value.trim() || !campo.current.checkValidity()) { setError("Escribe tu correo completo."); campo.current?.focus(); return; }
    setFase("enviando"); setError("");
    try {
      const r = await fetch("/api/avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo, slug, ficha: await ficha() }) });
      if (!r.ok) throw new Error(String((await r.json().catch(() => ({}))).error ?? ""));
      contar("avisame", slug); setFase("listo");
    } catch (e) { setError((e instanceof Error && !(e instanceof TypeError) && e.message) || "No pudimos guardar tu aviso. Inténtalo en un rato."); setFase("abierto"); }
  }

  if (fase === "listo") return <p className="care-aviso-listo" role="status"><Check size={18} aria-hidden="true" /> Revisa tu correo y confirma para activar los avisos.</p>;
  return (
    <>
      <button type="button" className="care-button care-button-secondary" aria-expanded={visible} aria-controls="avisame" onClick={() => setFase(visible ? "cerrado" : "abierto")}><Bell size={18} aria-hidden="true" /> Avísame</button>
      {visible && (
        <form id="avisame" className="care-aviso" onSubmit={enviar} noValidate>
          <label htmlFor="correo">{abierta ? "Te escribimos si cambia la fecha y cuando convenga reservar." : "Te escribimos cuando abra la inscripción, si cambia la fecha y cuando convenga reservar."}</label>
          <div>
            <input ref={campo} id="correo" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={254} placeholder="tu@correo.com" value={correo} aria-invalid={Boolean(error)} aria-describedby={error ? "correo-error" : undefined} onChange={(e) => { setCorreo(e.target.value); setError(""); }} />
            <button className="care-button" disabled={fase === "enviando"}>{fase === "enviando" ? "Enviando…" : "Avisarme"}</button>
          </div>
          {error && <p id="correo-error" className="care-error" role="alert">{error}</p>}
        </form>
      )}
    </>
  );
}
