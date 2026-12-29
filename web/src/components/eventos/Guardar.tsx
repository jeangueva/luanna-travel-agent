"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { guardarTemporada, leerTemporada } from "@/lib/temporada";

/** Suma o quita la competencia de "Mis carreras". */
export function Guardar({ slug }: { slug: string }) {
  const [guardada, setGuardada] = useState(false);
  const [aviso, setAviso] = useState("");
  useEffect(() => { setGuardada(leerTemporada().includes(slug)); }, [slug]);
  function cambiar() {
    const lista = leerTemporada(), nueva = guardada ? lista.filter((s) => s !== slug) : [...lista, slug];
    if (!guardarTemporada(nueva)) { setAviso("Tu navegador no permite guardar."); return; }
    setGuardada(!guardada); setAviso(guardada ? "" : "ok");
  }
  return (
    <>
      <button type="button" className="care-button care-button-secondary" aria-pressed={guardada} onClick={cambiar}>{guardada ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />} {guardada ? "Guardada" : "Guardar"}</button>
      <p className="care-guardada" role="status">{aviso === "ok" ? <>Está en <a href="/mis-carreras">Mis carreras</a>.</> : aviso}</p>
    </>
  );
}
