"use client";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CATEGORIAS, ETIQUETA_CATEGORIA, esCategoria, type Categoria } from "@/lib/eventos-types";
import { IconoDeporte } from "./IconoDeporte";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

const PAGINA = 12;
const LATAM = "Latinoamérica";
const ISO_LATAM = new Set(["AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"]);
const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Buscador, chips por deporte y lista. Los filtros viven en la URL para poder compartirlos. */
export function Calendario({ eventos, deporteInicial = null }: { eventos: EventoResumen[]; deporteInicial?: Categoria | null }) {
  const [deporte, setDeporte] = useState<Categoria | null>(deporteInicial);
  const [texto, setTexto] = useState("");
  const [pais, setPais] = useState("");
  const [visibles, setVisibles] = useState(PAGINA);
  // La entrada escalonada es solo al llegar; al filtrar, la lista responde al instante.
  const [entrando, setEntrando] = useState(true);
  useEffect(() => { const t = setTimeout(() => setEntrando(false), 1600); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("deporte") ?? "";
    if (esCategoria(d) && eventos.some((e) => e.categoria === d)) setDeporte(d);
    setTexto(q.get("buscar") ?? ""); setPais(q.get("pais") ?? "");
  }, [eventos]);
  function aplicar(cambio: { deporte?: Categoria | null; texto?: string; pais?: string }) {
    const v = { deporte, texto, pais, ...cambio };
    setDeporte(v.deporte); setTexto(v.texto); setPais(v.pais); setVisibles(PAGINA);
    const q = new URLSearchParams();
    if (v.deporte && v.deporte !== deporteInicial) q.set("deporte", v.deporte);
    if (v.texto) q.set("buscar", v.texto);
    if (v.pais) q.set("pais", v.pais);
    window.history.replaceState({}, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
  }

  // Un deporte sin fechas no aparece; vuelve solo cuando el calendario tenga alguna.
  const deportes = useMemo(() => CATEGORIAS.filter((c) => eventos.some((e) => e.categoria === c)), [eventos]);
  const paises = useMemo(() => [...new Set(eventos.map((e) => e.pais))].sort((a, b) => a.localeCompare(b, "es")), [eventos]);
  const sinDeporte = useMemo(() => {
    const palabras = plano(texto).split(/\s+/).filter(Boolean);
    return eventos.filter((e) => {
      if (pais === LATAM ? !ISO_LATAM.has(e.iso) : pais && e.pais !== pais) return false;
      const donde = plano(`${e.nombre} ${e.ciudad} ${e.pais} ${ETIQUETA_CATEGORIA[e.categoria]}`);
      return palabras.every((p) => donde.includes(p));
    });
  }, [eventos, texto, pais]);
  const lista = deporte ? sinDeporte.filter((e) => e.categoria === deporte) : sinDeporte;

  return (
    <div className="care-calendar">
      <div className="care-filters">
        <label className="care-search">
          <span className="sr-only">Busca por competencia o ciudad</span>
          <Search size={20} aria-hidden="true" />
          <input type="search" value={texto} onChange={(e) => aplicar({ texto: e.target.value })} placeholder="Competencia o ciudad" />
        </label>
        <label>
          <span className="sr-only">País</span>
          <select value={pais} onChange={(e) => aplicar({ pais: e.target.value })}>
            <option value="">Todos los países</option>
            <option>{LATAM}</option>
            {paises.map((p) => <option key={p}>{p}</option>)}
          </select>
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
          <button type="button" className="care-button" onClick={() => aplicar({ deporte: null, texto: "", pais: "" })}>Ver todas</button>
        </div>
      )}
    </div>
  );
}
