"use client";
import { useMemo, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { ficha } from "@/lib/clics";
import { CATEGORIAS, ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { esPais } from "@/lib/propuestas";
import { Selector } from "./Panel";

const LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
/** Donde está casi todo el calendario: primero, para no buscarlos en una lista de 250. */
const PRIMERO = ["PE", "MX", "CO", "CL", "AR", "BR", "EC", "ES", "US"];

/** Un organizador manda su competencia; el equipo la revisa antes de que aparezca. */
export function AgregarCompetencia({ hoy }: { hoy: string }) {
  const paises = useMemo(() => {
    const r = new Intl.DisplayNames("es", { type: "region", fallback: "none" });
    const todos = LETRAS.flatMap((a) => LETRAS.map((b) => a + b)).map((iso) => ({ valor: iso, nombre: r.of(iso) ?? "" })).filter((p) => esPais(p.valor) && p.nombre.length < 40);
    const unicos = [...new Map(todos.map((p) => [p.nombre, p])).values()];
    return [...PRIMERO.map((i) => unicos.find((p) => p.valor === i)!).filter(Boolean), ...unicos.filter((p) => !PRIMERO.includes(p.valor)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))];
  }, []);
  const [categoria, setCategoria] = useState(""), [iso, setIso] = useState(""), [inicio, setInicio] = useState("");
  const [fase, setFase] = useState<"llenar" | "enviando" | "listo">("llenar"), [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (fase === "enviando") return;
    if (!categoria) { setError("Elige el deporte."); return; }
    if (!iso) { setError("Elige el país."); return; }
    if (!form.current!.reportValidity()) return;
    setFase("enviando"); setError("");
    const datos = Object.fromEntries(new FormData(form.current!));
    try {
      const r = await fetch("/api/propuestas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...datos, categoria, iso, ficha: await ficha() }) });
      if (!r.ok) throw new Error(String((await r.json().catch(() => ({}))).error ?? ""));
      setFase("listo"); window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setError((e instanceof Error && !(e instanceof TypeError) && e.message) || "No pudimos enviarla. Inténtalo en un rato."); setFase("llenar"); }
  }

  if (fase === "listo") return (
    <div className="care-aviso care-aviso-listo" role="status">
      <span className="care-icon-box"><CircleCheck size={26} aria-hidden="true" /></span>
      <p>Gracias. La revisamos en la web oficial y, si todo está bien, aparece en el calendario en unos días. Si falta algo, te escribimos.</p>
      <a className="care-button care-button-secondary" href="/">Ver competencias</a>
    </div>
  );
  return (
    <form ref={form} className="care-agregar" onSubmit={enviar} noValidate={false}>
      <label className="care-field">Nombre de la competencia<input name="nombre" required maxLength={120} placeholder="Maratón de Lima" /></label>
      <div className="care-field-grid">
        <div className="care-field">Deporte<Selector titulo="Elige el deporte" valor={categoria} onCambio={(v) => { setCategoria(v); setError(""); }} opciones={CATEGORIAS.map((c) => ({ valor: c, nombre: ETIQUETA_CATEGORIA[c] }))} /></div>
        <div className="care-field">País<Selector titulo="Elige el país" valor={iso} onCambio={(v) => { setIso(v); setError(""); }} opciones={paises} /></div>
      </div>
      <label className="care-field">Ciudad<input name="ciudad" required maxLength={80} placeholder="Lima" /></label>
      <div className="care-field-grid">
        <label className="care-field">Fecha<input name="inicio" type="date" required min={hoy} value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>
        <label className="care-field">Termina (si dura más de un día)<input name="fin" type="date" min={inicio || hoy} /></label>
      </div>
      <label className="care-field">Web oficial<input name="url" type="url" required inputMode="url" placeholder="https://" maxLength={300} /></label>
      <label className="care-field">Distancias (opcional)<input name="detalle" maxLength={120} placeholder="10K, 21K y 42K" /></label>
      <label className="care-field">Tu correo<input name="correo" type="email" required autoComplete="email" placeholder="tu@correo.com" /><small className="care-helper">Solo para escribirte si falta algo. No lo publicamos.</small></label>
      {/* Para robots: una persona no lo ve. */}
      <label className="care-trampa" aria-hidden="true">Sitio<input name="sitio" tabIndex={-1} autoComplete="off" /></label>
      {error && <p className="care-error" role="alert">{error}</p>}
      <button className="care-button care-wide" disabled={fase === "enviando"}>{fase === "enviando" ? "Enviando…" : "Enviar para revisión"}</button>
    </form>
  );
}
