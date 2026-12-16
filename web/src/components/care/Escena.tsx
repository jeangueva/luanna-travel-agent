import type { ReactNode } from "react";

/** Titular que entra palabra por palabra. Solo CSS: sin JavaScript se ve igual, ya en su sitio. */
export function Titular({ children }: { children: string }) {
  const palabras = children.split(/\s+/);
  return <h1 className={`care-display${children.length > 22 ? " care-display-long" : ""}`}>{palabras.map((p, i) => <span key={i}><span className="care-word"><span style={{ "--i": i } as React.CSSProperties}>{p}</span></span>{i < palabras.length - 1 && " "}</span>)}</h1>;
}

/** Tarjeta grande con un amanecer entre cerros; el contenido va encima, en un panel de vidrio. */
export function Escena({ children }: { children: ReactNode }) {
  return (
    <div className="care-scene">
      <div className="care-scene-sky" aria-hidden="true">
        <span className="care-scene-sun" />
        <svg viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="c1" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9c7ac" /><stop offset="1" stopColor="#efd9c4" /></linearGradient>
            <linearGradient id="c2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d99f7c" /><stop offset="1" stopColor="#e6bd9d" /></linearGradient>
            <linearGradient id="c3" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b3704f" /><stop offset="1" stopColor="#c98a66" /></linearGradient>
            <linearGradient id="c4" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#6f4330" /><stop offset="1" stopColor="#4a2b1d" /></linearGradient>
          </defs>
          <path fill="url(#c1)" d="M0 250C120 190 210 130 330 150S520 260 660 220 860 70 990 90s190 130 300 110 110-40 150-50v410H0Z" />
          <path fill="url(#c2)" d="M0 330c150-20 230-110 370-90s200 110 340 90 220-120 370-100 230 80 360 50v280H0Z" />
          <path fill="url(#c3)" d="M0 420c130-50 260-60 400-20s250 50 400 0 260-70 390-40 170 40 250 20v180H0Z" />
          <path fill="url(#c4)" d="M0 500c180-60 330-40 500-10s330 20 500-20 300-30 440 0v90H0Z" />
        </svg>
      </div>
      <div className="care-glass">{children}</div>
    </div>
  );
}
