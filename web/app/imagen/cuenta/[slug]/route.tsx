import { ImageResponse } from "next/og";
import { calendario, hoyISO } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { diasFaltantes, rangoFechas } from "@/lib/fechas";
import { INTER_TIGHT } from "@/lib/fuente-imagen";

/** El amanecer de la portada, en vertical para historias. */
const PAISAJE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c9dcec"/><stop offset=".4" stop-color="#ece3d7"/><stop offset=".72" stop-color="#f5dfc6"/><stop offset="1" stop-color="#f0c9a6"/></linearGradient>
<radialGradient id="o"><stop stop-color="#fff6e2"/><stop offset=".35" stop-color="#ffe2b8" stop-opacity=".6"/><stop offset="1" stop-color="#ffe2b8" stop-opacity="0"/></radialGradient></defs>
<rect width="1080" height="1920" fill="url(#s)"/><circle cx="760" cy="1180" r="420" fill="url(#o)"/>
<path fill="#ecd0b8" d="M0 1420c130-50 220-100 330-85s170 75 290 45 160-100 260-85 120 70 200 60v565H0Z"/>
<path fill="#dca886" d="M0 1500c140-20 210-80 330-60s180 70 300 55 200-80 300-65 110 40 150 25v465H0Z"/>
<path fill="#b87755" d="M0 1600c120-35 220-40 340-12s210 30 340 0 220-40 400-5v337H0Z"/>
<path fill="#5a3525" d="M0 1720c160-40 290-22 430-6s290 8 430-12 160-12 220-6v224H0Z"/></svg>`;
const FONDO = `data:image/svg+xml;base64,${btoa(PAISAJE)}`;
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

/** /imagen/cuenta/<competencia>.png: "Faltan N días", 1080×1920 para historias. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.replace(/\.png$/, "");
  const e = (await calendario()).find((x) => x.slug === slug);
  if (!e) return new Response("No existe", { status: 404 });
  const d = diasFaltantes(e.inicio, new Date(`${hoyISO()}T12:00:00`));
  const [numero, texto] = d > 1 ? [String(d), "días para"] : d === 1 ? ["1", "día para"] : d === 0 ? ["Hoy", "es"] : ["Ya", "corrí"];
  const titulo = e.nombre;
  const imagen = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "110px 90px", fontFamily: "Inter Tight", color: "#2a1a12", backgroundImage: `url(${FONDO})`, backgroundSize: "1080px 1920px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 52, fontWeight: 500, letterSpacing: -2 }}>
        <span>luanna.app</span>
        <span style={{ fontSize: 32, letterSpacing: 0, padding: "12px 30px", borderRadius: 99, background: "#3b2116", color: "#f6ede2" }}>{ETIQUETA_CATEGORIA[e.categoria]}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 190 }}>
        <div style={{ fontSize: numero.length > 3 ? 260 : 340, fontWeight: 500, lineHeight: 0.9, letterSpacing: -14 }}>{numero}</div>
        <div style={{ fontSize: 64, marginTop: 30, color: "#4a382d" }}>{texto}</div>
        <div style={{ fontSize: titulo.length > 30 ? 84 : 104, lineHeight: 1.02, letterSpacing: -4, marginTop: 16 }}>{titulo}</div>
        <div style={{ marginTop: 36, fontSize: 42, color: "#4a382d" }}>{`${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}`}</div>
      </div>
    </div>,
    { width: 1080, height: 1920, fonts: ([400, 500] as const).map((weight) => ({ name: "Inter Tight", data: bytes(INTER_TIGHT[weight]), weight, style: "normal" as const })) },
  );
  // Cambia cada día: no más de una hora en caché.
  imagen.headers.set("Cache-Control", "public, max-age=600, s-maxage=3600");
  return imagen;
}
