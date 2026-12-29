import type { CSSProperties } from "react";
import type { Categoria } from "@/lib/eventos-types";

type Paleta = { /** Solo para orientarse aquí. */ pais: string; /** De arriba abajo. Arriba siempre claro: ahí se lee el título. */ cielo: [string, string, string, string]; sol: string; /** Del cerro más lejano al más cercano: [cresta, base]. */ cerros: [string, string][] };

/** Cada una sigue de cerca al color de la anterior, para que el cambio apenas se note. La última vuelve a la primera. */
export const PALETAS: Paleta[] = [
  { pais: "Perú", cielo: ["#c9dcec", "#e4e2dc", "#f5dfc6", "#f0c9a6"], sol: "255, 236, 205", cerros: [["#e9c7ac", "#efd9c4"], ["#d99f7c", "#e6bd9d"], ["#b3704f", "#c98a66"], ["#6f4330", "#4a2b1d"]] },
  { pais: "México", cielo: ["#d9dcea", "#f0dfdd", "#f8d9c8", "#f3b9a2"], sol: "255, 232, 208", cerros: [["#eebfb0", "#f3d3c5"], ["#dc917f", "#e8b19f"], ["#b25a5c", "#c97a74"], ["#6b3140", "#47202c"]] },
  { pais: "Japón", cielo: ["#d6ddee", "#ebe0e8", "#f6dadd", "#eebfc8"], sol: "255, 238, 232", cerros: [["#e3c3d0", "#eed7df"], ["#c295ac", "#d7b4c4"], ["#866a8e", "#a288a7"], ["#443a5a", "#2d2740"]] },
  { pais: "Chile", cielo: ["#cfe0ef", "#dde1ee", "#e6dcea", "#d3c4de"], sol: "250, 241, 246", cerros: [["#c5c3dc", "#d8d6e8"], ["#98a0c5", "#b6bbd7"], ["#5f7197", "#7e8eb0"], ["#2e3d5a", "#1f2a40"]] },
  { pais: "Brasil", cielo: ["#cde6e8", "#dfeae0", "#f0ebcf", "#dfdfae"], sol: "255, 247, 214", cerros: [["#bfd6bb", "#d4e3cb"], ["#8bb795", "#aacdaa"], ["#4d8570", "#6ea088"], ["#234a40", "#17332c"]] },
  { pais: "Italia", cielo: ["#d3e2e8", "#e9e6d6", "#f6e5bf", "#ecd095"], sol: "255, 242, 204", cerros: [["#dccf9f", "#e8dfbd"], ["#bfae6c", "#d3c48f"], ["#8a7d42", "#a4965c"], ["#4c4526", "#332e19"]] },
];

const CERROS = [
  "M0 250C120 190 210 130 330 150S520 260 660 220 860 70 990 90s190 130 300 110 110-40 150-50v410H0Z",
  "M0 330c150-20 230-110 370-90s200 110 340 90 220-120 370-100 230 80 360 50v280H0Z",
  "M0 420c130-50 260-60 400-20s250 50 400 0 260-70 390-40 170 40 250 20v180H0Z",
  "M0 500c180-60 330-40 500-10s330 20 500-20 300-30 440 0v90H0Z",
];

/** El color de cada competencia: el de su deporte, el mismo de las tarjetas de la portada (`.care-mini-cover` en care.css). */
const TRAIL: Paleta = { pais: "", cielo: ["#d3e0dc", "#e4e4d3", "#efe7cf", "#dcd5ae"], sol: "255, 248, 222", cerros: [["#c5c8a6", "#d9dac0"], ["#a9ab86", "#c0c2a0"], ["#737b59", "#8e9571"], ["#3d442e", "#282d1e"]] };
const AGUA: Paleta = { pais: "", cielo: ["#cfe2ee", "#dde8ee", "#e6eef2", "#c4dce8"], sol: "255, 252, 240", cerros: [["#b5d0df", "#cfe1ea"], ["#8fb4c9", "#aecbda"], ["#4f7f9b", "#7099b0"], ["#1f3f54", "#152c3b"]] };
const BICI: Paleta = { pais: "", cielo: ["#d5e2ea", "#ebe6d8", "#f7e6c4", "#f0cf90"], sol: "255, 243, 208", cerros: [["#e9cf98", "#f1dfb8"], ["#e0b667", "#eccb8d"], ["#b07d35", "#c79a55"], ["#5a3b12", "#3d280c"]] };
const TRI: Paleta = { pais: "", cielo: ["#d9dfea", "#ecdfdd", "#f6ddd2", "#eeb9a6"], sol: "255, 236, 222", cerros: [["#e6b5a4", "#f0cfc2"], ["#d68d76", "#e4aa97"], ["#a85547", "#c17465"], ["#572821", "#3b1a15"]] };
const HYROX: Paleta = { pais: "", cielo: ["#d9dde2", "#e3dfdd", "#e7dfdb", "#cdbeb7"], sol: "255, 249, 243", cerros: [["#c9b9b1", "#dacdc7"], ["#a68f86", "#bfaca4"], ["#6d544b", "#8a7067"], ["#3a2821", "#271a15"]] };
const POR_DEPORTE: Partial<Record<Categoria, Paleta>> = { trail: TRAIL, natacion: AGUA, acuatlon: AGUA, ciclismo: BICI, acuabike: BICI, triatlon: TRI, duatlon: TRI, hyrox: HYROX };

/**
 * El paisaje de fondo, de lado a lado. Con `deporte` es uno solo y no cambia (detalle de una competencia y páginas por país);
 * sin él pasa despacio por los colores de varios países (portada). Solo CSS (`.care-paisaje`).
 */
export function Paisajes({ deporte }: { deporte?: Categoria }) {
  const paletas = deporte ? [POR_DEPORTE[deporte] ?? PALETAS[0]] : PALETAS;
  return (
    <div className="care-hero-fondo" aria-hidden="true"><div>
      {paletas.map((p, i) => (
        <div key={i} className="care-paisaje" style={{ "--n": i, background: `linear-gradient(180deg, ${p.cielo[0]} 0%, ${p.cielo[1]} 30%, ${p.cielo[2]} 62%, ${p.cielo[3]} 100%)` } as CSSProperties}>
          <span style={{ background: `radial-gradient(circle, rgba(${p.sol}, 0.95), rgba(${p.sol}, 0.5) 30%, rgba(${p.sol}, 0) 66%)` }} />
          <svg viewBox="0 0 1440 560" preserveAspectRatio="none">
            <defs>{p.cerros.map(([a, b], j) => <linearGradient key={j} id={`p${i}${j}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}</defs>
            {CERROS.map((d, j) => <path key={j} fill={`url(#p${i}${j})`} d={d} />)}
          </svg>
        </div>
      ))}
    </div></div>
  );
}
