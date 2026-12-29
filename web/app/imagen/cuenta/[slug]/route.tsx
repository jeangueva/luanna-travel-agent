import { ImageResponse } from "next/og";
import { calendario, hoyISO } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { diasFaltantes, rangoFechas } from "@/lib/fechas";
import { fondoVertical } from "@/lib/fondo";
import { HISTORIA, frase } from "@/lib/historia";

/** /imagen/cuenta/<competencia>.png: "Voy a correr en Panamá. Faltan 61 días". 1080×1920 para historias. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.replace(/\.png$/, "");
  const e = (await calendario()).find((x) => x.slug === slug);
  if (!e) return new Response("No existe", { status: 404 });
  const d = diasFaltantes(e.inicio, new Date(`${hoyISO()}T12:00:00`));
  const imagen = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "120px 90px", fontFamily: "Inter Tight", color: "#2a1a12", backgroundImage: `url(${fondoVertical(e.categoria)})`, backgroundSize: "1080px 1920px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 52, fontWeight: 500, letterSpacing: -2 }}>
        <span>luanna.app</span>
        <span style={{ fontSize: 32, letterSpacing: 0, padding: "12px 30px", borderRadius: 99, background: "#3b2116", color: "#f6ede2" }}>{ETIQUETA_CATEGORIA[e.categoria]}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 130 }}>
        <div style={{ fontSize: 66, color: "#4a382d" }}>{frase(e.categoria, d)}</div>
        <div style={{ fontSize: e.pais.length > 14 ? 96 : e.pais.length > 9 ? 136 : 180, fontWeight: 500, lineHeight: 1.05, letterSpacing: -6 }}>{e.pais}</div>
        {d > 0 && <div style={{ fontSize: 66, marginTop: 50, color: "#4a382d" }}>{d === 1 ? "Falta" : "Faltan"}</div>}
        {d > 0 && <div style={{ display: "flex", alignItems: "baseline", marginTop: 10 }}><span style={{ fontSize: 300, fontWeight: 500, lineHeight: 0.9, letterSpacing: -14 }}>{String(d)}</span><span style={{ fontSize: 66, marginLeft: 36, color: "#4a382d" }}>{d === 1 ? "día" : "días"}</span></div>}
        <div style={{ fontSize: e.nombre.length > 30 ? 60 : 72, fontWeight: 500, lineHeight: 1.08, letterSpacing: -2, marginTop: 60 }}>{e.nombre}</div>
        <div style={{ marginTop: 20, fontSize: 42, color: "#4a382d" }}>{`${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}`}</div>
      </div>
    </div>,
    HISTORIA(),
  );
  // Cambia cada día: no más de una hora en caché.
  imagen.headers.set("Cache-Control", "public, max-age=600, s-maxage=3600");
  return imagen;
}
