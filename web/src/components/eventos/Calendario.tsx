"use client";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CATEGORIAS, ETIQUETA_CATEGORIA, esCategoria, type Categoria } from "@/lib/eventos-types";
import { IconoDeporte } from "./IconoDeporte";
import { Paises, type Pais } from "./Paises";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

const PAGINA = 12;
const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Buscador, chips por deporte y lista. Los filtros viven en la URL para poder compartirlos. */
export function Calendario({ eventos, deporteInicial = null }: { eventos: EventoResumen[]; deporteInicial?: Categoria | null }) {
  const [deporte, setDeporte] = useState<Categoria | null>(deporteInicial);
  const [texto, setTexto] = useState("");
  const [paises, setPaises] = useState<string[]>([]);
  const [visibles, setVisibles] = useState(PAGINA);
  // La entrada escalonada es solo al llegar; al filtrar, la lista responde al instante.
  const [entrando, setEntrando] = useState(true);
  useEffect(() => { const t = setTimeout(() => setEntrando(false), 1600); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("deporte") ?? "";
    if (esCategoria(d) && eventos.some((e) => e.categoria === d)) setDeporte(d);
    setTexto(q.get("buscar") ?? ""); setPaises((q.get("pais") ?? "").split(",").filter((p) => eventos.some((e) => e.pais === p)));
  }, [eventos]);
  function aplicar(cambio: { deporte?: Categoria | null; texto?: string; paises?: string[] }) {
    const v = { deporte, texto, paises, ...cambio };
    setDeporte(v.deporte); setTexto(v.texto); setPaises(v.paises); setVisibles(PAGINA);
    const q = new URLSearchParams();
    if (v.deporte && v.deporte !== deporteInicial) q.set("deporte", v.deporte);
    if (v.texto) q.set("buscar", v.texto);
    if (v.paises.length) q.set("pais", v.paises.join(","));
    window.history.replaceState({}, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
  }

  // Un deporte sin fechas no aparece; vuelve solo cuando el calendario tenga alguna.
  const deportes = useMemo(() => CATEGORIAS.filter((c) => eventos.some((e) => e.categoria === c)), [eventos]);
  // Los países con competencias del deporte elegido, más los que ya estén marcados.
  const opciones = useMemo(() => {
    const m = new Map<string, Pais>();
    for (const e of eventos) {
      const p = m.get(e.pais) ?? { nombre: e.pais, iso: e.iso, n: 0 };
      if (!deporte || e.categoria === deporte) p.n++;
      m.set(e.pais, p);
    }
    return [...m.values()].filter((p) => p.n > 0 || paises.includes(p.nombre)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [eventos, deporte, paises]);
  const sinDeporte = useMemo(() => {
    const palabras = plano(texto).split(/\s+/).filter(Boolean);
    return eventos.filter((e) => {
      if (paises.length && !paises.includes(e.pais)) return false;
      const donde = plano(`${e.nombre} ${e.ciudad} ${e.pais} ${ETIQUETA_CATEGORIA[e.categoria]}`);
      return palabras.every((p) => donde.includes(p));
    });
  }, [eventos, texto, paises]);
  const lista = deporte ? sinDeporte.filter((e) => e.categoria === deporte) : sinDeporte;

  return (
    <div className="care-calendar">
      <div className="care-filters">
        <label className="care-search">
          <span className="sr-only">Busca por competencia o ciudad</span>
          <Search size={20} aria-hidden="true" />
          <input type="search" value={texto} onChange={(e) => aplicar({ texto: e.target.value })} placeholder="Competencia o ciudad" />
        </label>
      </div>

      <div className="care-sports" role="group" aria-label="Deporte">
        <button type="button" aria-pressed={!deporte} onClick={() => aplicar({ deporte: null })}>Todos</button>
        {deportes.map((c) => (
          <button key={c} type="button" aria-pressed={deporte === c} onClick={() => aplicar({ deporte: c })}>
            <IconoDeporte deporte={c} size={18} /> {ETIQUETA_CATEGORIA[c]}
          </button>
        ))}
      </div>

      <Paises paises={opciones} elegidos={paises} onCambio={(p) => aplicar({ paises: p })} />

      <p className="sr-only care-count-line" role="status">
        {lista.length === 1 ? "1 competencia" : `${lista.length} competencias`}
      </p>
      {lista.length ? (
        <>
          <ul className={`care-event-list${entrando ? " entrando" : ""}`}>{lista.slice(0, visibles).map((e, i) => <li key={e.slug} style={{ "--i": i } as React.CSSProperties}><TarjetaEvento evento={e} /></li>)}</ul>
          {lista.length > visibles && <p className="care-more"><button type="button" className="care-button care-button-secondary" onClick={() => setVisibles(visibles + PAGINA)}>Ver más</button></p>}
        </>
      ) : (
        <div className="care-panel care-empty">
          <h3>No hay competencias así</h3>
          <button type="button" className="care-button" onClick={() => aplicar({ deporte: null, texto: "", paises: [] })}>Ver todas</button>
        </div>
      )}
    </div>
  );
}
