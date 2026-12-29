"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";

const SALIDA_MS = 240;
/** En pantallas grandes es una ventana al centro y no se arrastra. Mismo corte que care.css. */
const desdeAbajo = () => matchMedia("(max-width: 760px)").matches;
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Desplegable de Luanna: un botón que abre un panel, desde abajo en celular y al centro
 * en pantallas grandes. Usa <dialog>,
 * que ya trae el foco atrapado, Escape y el fondo inactivo.
 * Se cierra con la X, tocando fuera, con Escape o, en celular, arrastrándolo hacia abajo.
 */
export function Panel({ titulo, className, marcado, boton, children, pie }: {
  titulo: string; className: string; marcado?: boolean; boton: ReactNode;
  children: (cerrar: () => void) => ReactNode; pie?: (cerrar: () => void) => ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null), reloj = useRef<ReturnType<typeof setTimeout> | null>(null), desde = useRef<number | null>(null);
  const [abierto, setAbierto] = useState(false), [saliendo, setSaliendo] = useState(false), [bajada, setBajada] = useState(0);
  const id = useId();

  useEffect(() => {
    if (!abierto) return;
    const d = ref.current!;
    d.showModal();
    // Con una opción ya elegida, el panel abre a su altura.
    d.querySelector(".care-sheet-body [aria-pressed='true']")?.scrollIntoView({ block: "nearest" });
    // En celular no se enfoca el campo: el teclado taparía el panel mientras sube.
    if (!desdeAbajo()) d.querySelector<HTMLElement>("[data-foco]")?.focus();
  }, [abierto]);
  useEffect(() => () => { if (reloj.current) clearTimeout(reloj.current); }, []);

  function cerrar() {
    if (reloj.current) return;
    setSaliendo(true);
    reloj.current = setTimeout(() => {
      reloj.current = null;
      ref.current?.close(); // Devuelve el foco al botón.
    }, sinMovimiento() ? 0 : SALIDA_MS);
  }
  function soltar(e: PointerEvent) {
    if (desde.current === null) return;
    const baja = e.clientY - desde.current;
    desde.current = null;
    if (baja > 90 && e.type === "pointerup") cerrar(); else setBajada(0);
  }

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" aria-expanded={abierto} data-marcado={marcado || undefined} onClick={() => setAbierto(true)}>{boton}</button>
      {abierto && (
        <dialog
          ref={ref} className="care-sheet" aria-labelledby={id} data-saliendo={saliendo || undefined} data-arrastrando={bajada > 0 || undefined}
          style={{ "--bajada": `${bajada}px` } as CSSProperties}
          // React sube estos avisos: sin mirar quién avisa, cerrar un panel interior cerraría también este.
          onClose={(e) => { if (e.target !== e.currentTarget) return; setAbierto(false); setSaliendo(false); setBajada(0); }}
          onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); cerrar(); }} onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}
        >
          <div className="care-sheet-box">
            <div
              className="care-sheet-head"
              onPointerDown={(e) => { if ((e.target as Element).closest("button") || !desdeAbajo()) return; desde.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { if (desde.current !== null) setBajada(Math.max(0, e.clientY - desde.current)); }}
              onPointerUp={soltar} onPointerCancel={soltar}
            >
              <h2 id={id}>{titulo}</h2>
              <button type="button" aria-label="Cerrar" onClick={cerrar}><X size={20} aria-hidden="true" /></button>
            </div>
            <div className="care-sheet-body">{children(cerrar)}</div>
            {pie && <div className="care-sheet-foot">{pie(cerrar)}</div>}
          </div>
        </dialog>
      )}
    </>
  );
}

export function Opcion({ elegida, ancha, onClick, children }: { elegida: boolean; ancha?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="care-option" aria-pressed={elegida} data-ancha={ancha || undefined} onClick={onClick}><span>{children}</span>{elegida && <Check size={18} aria-hidden="true" />}</button>;
}

/** Campo con el aspecto de los demás, que abre un panel para elegir una sola cosa. */
export function Selector({ titulo, opciones, valor, onCambio, vacio, propio, extra }: {
  titulo: string; opciones: { valor: string; nombre: string; /** Para que entre en el botón. */ corto?: string }[]; valor: string; onCambio: (v: string) => void;
  /** Primera opción, que quita el filtro. */ vacio?: string;
  /** Lo elegido en `extra`, para el botón. */ propio?: string; /** Otra forma de elegir, bajo la lista. */ extra?: (cerrar: () => void) => ReactNode;
}) {
  const actual = opciones.find((o) => o.valor === valor);
  return (
    <Panel titulo={titulo} className="care-select" marcado={Boolean(vacio && (actual || propio))} boton={<>{actual ? <span><span className="sr-only">{titulo}: </span>{actual.corto ?? actual.nombre}</span> : <span>{propio ?? titulo}</span>}<ChevronDown size={20} aria-hidden="true" /></>}>
      {(cerrar) => (
        <><div className="care-options">
          {vacio && <Opcion ancha elegida={!valor && !propio} onClick={() => { onCambio(""); cerrar(); }}>{vacio}</Opcion>}
          {opciones.map((o) => <Opcion key={o.valor} elegida={o.valor === valor} onClick={() => { onCambio(o.valor); cerrar(); }}>{o.nombre}</Opcion>)}
        </div>{extra?.(cerrar)}</>
      )}
    </Panel>
  );
}
