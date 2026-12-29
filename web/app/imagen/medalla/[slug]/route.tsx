import { ImageResponse } from "next/og";
import { calendario, hoyISO } from "@/lib/eventos";
import { rangoFechas } from "@/lib/fechas";
import { enDatos, fondoVertical } from "@/lib/fondo";
import { HISTORIA } from "@/lib/historia";
import { medallaSvg } from "@/lib/medalla";

/** /imagen/medalla/<competencia>.png, para quien ya la corrió. Antes de la carrera no existe. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.replace(/\.png$/, "");
  const e = (await calendario()).find((x) => x.slug === slug);
  if (!e || e.inicio > hoyISO()) return new Response("No existe", { status: 404 });
  const medalla = enDatos(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" width="640" height="832">${medallaSvg(e.categoria, e.iso)}</svg>`);
  const imagen = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", padding: "0 80px", fontFamily: "Inter Tight", color: "#2a1a12", backgroundImage: `url(${fondoVertical(e.categoria)})`, backgroundSize: "1080px 1920px" }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={medalla} width={640} height={832} />
      <div style={{ fontSize: 120, fontWeight: 500, letterSpacing: -5, marginTop: 40 }}>¡Lo logré!</div>
      <div style={{ fontSize: e.nombre.length > 30 ? 60 : 74, fontWeight: 500, lineHeight: 1.08, letterSpacing: -2, marginTop: 24, textAlign: "center" }}>{e.nombre}</div>
      <div style={{ marginTop: 20, fontSize: 42, color: "#4a382d", textAlign: "center" }}>{`${rangoFechas(e.inicio, e.fin)} · ${e.ciudad}, ${e.pais}`}</div>
      <div style={{ position: "absolute", bottom: 90, fontSize: 48, fontWeight: 500, letterSpacing: -2, color: "#f6ede2" }}>luanna.app</div>
    </div>,
    HISTORIA(),
  );
  imagen.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return imagen;
}
