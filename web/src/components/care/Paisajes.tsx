import type { CSSProperties } from "react";
import type { Categoria } from "@/lib/eventos-types";
import { CERROS, PALETAS, paletaDe } from "@/lib/paletas";

/**
 * El paisaje de fondo, de lado a lado. Con `deporte` es uno solo y no cambia (detalle de una competencia y páginas por país);
 * sin él pasa despacio por los colores de varios países (portada). Solo CSS (`.care-paisaje`).
 */
export function Paisajes({ deporte }: { deporte?: Categoria }) {
  const paletas = deporte ? [paletaDe(deporte)] : PALETAS;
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
