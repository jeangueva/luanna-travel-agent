"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, Share2 } from "lucide-react";
import { contar, type Accion } from "@/lib/clics";
import { Panel } from "./Panel";

/** Imagen vertical para historias: se ve antes de compartir. Se pide al abrir, no antes. */
export function CompartirImagen({ opciones, tipo, titulo, boton, crear, className = "care-button care-button-secondary" }: {
  /** Una o varias carreras; con varias se elige cuál. */ opciones: { slug: string; nombre: string }[]; tipo: Extract<Accion, "cuenta" | "medalla" | "anio">; titulo: string; boton: ReactNode; className?: string;
  /** Sin esto, la imagen se pide al servidor. */ crear?: () => Promise<Blob>;
}) {
  return <Panel titulo={titulo} className={className} boton={boton}>{() => <Vista opciones={opciones.slice(0, 5)} tipo={tipo} crear={crear} />}</Panel>;
}

function Vista({ opciones, tipo, crear }: { crear?: () => Promise<Blob>; opciones: { slug: string; nombre: string }[]; tipo: "cuenta" | "medalla" | "anio" }) {
  const [slug, setSlug] = useState(opciones[0].slug), [archivo, setArchivo] = useState<File | null>(null), [vista, setVista] = useState(""), [fallo, setFallo] = useState(false);
  const nombre = opciones.find((o) => o.slug === slug)!.nombre;
  const dibujo = useRef(crear);
  useEffect(() => {
    const corte = new AbortController();
    let url = "";
    setArchivo(null); setVista(""); setFallo(false);
    // Se descarga ya: iPhone solo deja compartir justo después del toque.
    const pedir = async () => { const r = await fetch(`/imagen/${tipo}/${slug}.png`, { signal: corte.signal }); if (!r.ok) throw new Error(); return r.blob(); };
    (dibujo.current ?? pedir)().then((blob) => {
      const f = new File([blob], `luanna-${tipo === "anio" ? "mi-anio" : slug}.png`, { type: "image/png" });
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
