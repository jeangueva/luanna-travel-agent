"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Download, Share2 } from "lucide-react";
import { contar, type Accion } from "@/lib/clics";
import { Panel } from "./Panel";

/** Imagen vertical para historias: se ve antes de compartir. Se pide al abrir, no antes. */
export function CompartirImagen({ opciones, tipo, titulo, boton, className = "care-button care-button-secondary" }: {
  /** Una o varias carreras; con varias se elige cuál. */ opciones: { slug: string; nombre: string }[]; tipo: Extract<Accion, "cuenta" | "medalla">; titulo: string; boton: ReactNode; className?: string;
}) {
  return <Panel titulo={titulo} className={className} boton={boton}>{() => <Vista opciones={opciones.slice(0, 5)} tipo={tipo} />}</Panel>;
}

function Vista({ opciones, tipo }: { opciones: { slug: string; nombre: string }[]; tipo: "cuenta" | "medalla" }) {
  const [slug, setSlug] = useState(opciones[0].slug), [archivo, setArchivo] = useState<File | null>(null), [vista, setVista] = useState(""), [fallo, setFallo] = useState(false);
  const nombre = opciones.find((o) => o.slug === slug)!.nombre;
  useEffect(() => {
    const corte = new AbortController();
    let url = "";
    setArchivo(null); setVista(""); setFallo(false);
    // Se descarga ya: iPhone solo deja compartir justo después del toque.
    fetch(`/imagen/${tipo}/${slug}.png`, { signal: corte.signal }).then(async (r) => {
      if (!r.ok) throw new Error();
      const f = new File([await r.blob()], `luanna-${slug}.png`, { type: "image/png" });
      if (corte.signal.aborted) return;
      url = URL.createObjectURL(f); setArchivo(f); setVista(url);
    }).catch(() => { if (!corte.signal.aborted) setFallo(true); });
    return () => { corte.abort(); if (url) URL.revokeObjectURL(url); };
  }, [slug, tipo]);
  const compartible = archivo && navigator.canShare?.({ files: [archivo] }) && matchMedia("(pointer: coarse)").matches;
  return (
    <div className="care-historia">
      {opciones.length > 1 && <div className="care-elegir" role="group" aria-label="Qué carrera">{opciones.map((o) => <button key={o.slug} type="button" aria-pressed={o.slug === slug} onClick={() => setSlug(o.slug)}>{o.nombre}</button>)}</div>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="care-historia-vista">{vista ? <img src={vista} alt={`Imagen de ${nombre} para compartir`} /> : <p role="status">{fallo ? "No pudimos crear la imagen. Inténtalo en un momento." : "Creando tu imagen…"}</p>}</div>
      {archivo && (compartible
        ? <button type="button" className="care-button" onClick={() => { contar(tipo, slug); navigator.share({ files: [archivo] }).catch(() => { /* Cerró el menú. */ }); }}><Share2 size={18} aria-hidden="true" /> Compartir</button>
        : <a className="care-button" href={vista} download={archivo.name} onClick={() => contar(tipo, slug)}><Download size={18} aria-hidden="true" /> Guardar imagen</a>)}
    </div>
  );
}
