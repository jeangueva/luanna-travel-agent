import { ImageResponse } from "next/og";
import { calendario } from "@/lib/eventos";
import { ETIQUETA_CATEGORIA } from "@/lib/eventos-types";
import { rangoFechas } from "@/lib/fechas";
import { INTER_TIGHT } from "@/lib/fuente-imagen";

/** El mismo amanecer de la portada. */
const PAISAJE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c9dcec"/><stop offset=".35" stop-color="#ece3d7"/><stop offset=".7" stop-color="#f5dfc6"/><stop offset="1" stop-color="#f0c9a6"/></linearGradient>
<radialGradient id="o"><stop stop-color="#fff6e2"/><stop offset=".35" stop-color="#ffe2b8" stop-opacity=".6"/><stop offset="1" stop-color="#ffe2b8" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="url(#s)"/><circle cx="900" cy="330" r="300" fill="url(#o)"/>
<path fill="#ecd0b8" d="M0 450C140 400 230 350 340 365S520 440 640 410 800 310 900 325s180 90 300 70v235H0Z"/>
<path fill="#dca886" d="M0 500c150-20 220-80 350-60s190 70 320 55 210-80 330-65 130 40 200 25v175H0Z"/>
<path fill="#b87755" d="M0 555c130-35 240-40 370-12s230 30 370 0 240-40 460-5v92H0Z"/>
<path fill="#5a3525" d="M0 600c180-40 320-22 480-6s320 8 480-12 180-12 240-6v54H0Z"/></svg>`;
const FONDO = `data:image/svg+xml;base64,${btoa(PAISAJE)}`;
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

/** /imagen/<competencia>.png, o /imagen/luanna.png para el resto del sitio. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.replace(/\.png$/, "");
  const e = slug === "luanna" ? null : (await calendario()).find((x) => x.slug === slug);
  if (e === undefined) return new Response("No existe", { status: 404 });
  const titulo = e ? e.nombre : "Viaja a tu próxima competencia";
  const imagen = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 72px 150px", fontFamily: "Inter Tight", color: "#2a1a12", backgroundImage: `url(${FONDO})`, backgroundSize: "1200px 630px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 40, fontWeight: 500, letterSpacing: -2 }}>
        <span>luanna</span>
        <span style={{ fontSize: 26, letterSpacing: 0, padding: "10px 26px", borderRadius: 99, background: "#3b2116", color: "#f6ede2" }}>{e ? ETIQUETA_CATEGORIA[e.categoria] : "luanna.app"}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: titulo.length > 34 ? 72 : titulo.length > 22 ? 88 : 108, lineHeight: 1.02, letterSpacing: -4, maxWidth: 1050 }}>{titulo}</div>
        <div style={{ marginTop: 24, fontSize: 36, color: "#4a382d" }}>{e ? `${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}, ${e.pais}` : "Hoteles cerca y vuelos a cada sede"}</div>
        {e && <div style={{ marginTop: 10, fontSize: 30, color: "#4a382d" }}>Hoteles cerca y vuelos</div>}
      </div>
    </div>,
    { width: 1200, height: 630, fonts: ([400, 500] as const).map((weight) => ({ name: "Inter Tight", data: bytes(INTER_TIGHT[weight]), weight, style: "normal" as const })) },
  );
  imagen.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return imagen;
}
