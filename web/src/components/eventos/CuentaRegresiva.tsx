"use client";
import { useState } from "react";
import { Timer } from "lucide-react";
import { contar } from "@/lib/clics";

/** Comparte la imagen "Faltan N días". En el celular abre el menú de compartir con la imagen; si no se puede, la abre para guardarla. */
export function CuentaRegresiva({ slug, nombre }: { slug: string; nombre: string }) {
  const [ocupado, setOcupado] = useState(false);
  const url = `/imagen/cuenta/${slug}.png`;
  async function compartir() {
    setOcupado(true);
    contar("cuenta", slug);
    try {
      const blob = await (await fetch(url)).blob();
      const archivo = new File([blob], `cuenta-regresiva-${slug}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [archivo] }) && matchMedia("(pointer: coarse)").matches) await navigator.share({ files: [archivo], title: nombre });
      else window.open(url, "_blank", "noopener");
    } catch { /* Cerró el menú de compartir. */ }
    setOcupado(false);
  }
  return <button type="button" className="care-button care-button-secondary" onClick={compartir} disabled={ocupado}><Timer size={18} aria-hidden="true" /> {ocupado ? "Preparando…" : "Compartir cuenta regresiva"}</button>;
}
