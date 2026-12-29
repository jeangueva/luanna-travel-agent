"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { describir, type Filtro } from "@/lib/busquedas";
import { Plus, Search } from "lucide-react";
import { CATEGORIAS, ETIQUETA_CATEGORIA, esCategoria, type Categoria } from "@/lib/eventos-types";
import { contar } from "@/lib/clics";
import { hoyISO, nombreMes, rangoFechas } from "@/lib/fechas";
import { cabe, libreValido, mesesDeLibre, type Libre } from "@/lib/libre";
import { AvisameNuevas } from "./Avisame";
import { CercaDeTi, RADIO_KM, cercaDe, km, type Cerca } from "./CercaDeTi";
import { FechasLibres } from "./FechasLibres";
import { FilaDeporte } from "./FilaDeporte";
import { IconoDeporte } from "./IconoDeporte";
import { Paises, type Pais } from "./Paises";
import { Opcion, Panel, Selector } from "./Panel";
import { TarjetaEvento, type EventoResumen } from "./TarjetaEvento";

const PAGINA = 12, EN_FILA = 10;
/** Sin filtros basta un vistazo: debajo está cada deporte. */
const DE_ENTRADA = 6;
/** Los deportes a la vista; el resto queda en "Ver más". */
const A_LA_VISTA: readonly Categoria[] = ["running", "trail", "natacion", "ciclismo"];
const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** La competencia toca ese mes, aunque empiece a fines del anterior. */
const cae = (e: EventoResumen, mes: string) => /^\d{4}-\d\d$/.test(mes) && e.inicio.slice(0, 7) <= mes && e.fin.slice(0, 7) >= mes;

/** Buscador, mes, chips por deporte y lista. Los filtros viven en la URL para poder compartirlos. */
export function Calendario({ eventos, cabecera, destacada = null, deporteInicial = null, conAvisos = false }: { eventos: EventoResumen[]; /** Título: va sobre el mismo paisaje que el calendario. */ cabecera?: ReactNode; destacada?: string | null; deporteInicial?: Categoria | null; conAvisos?: boolean }) {
  const [deporte, setDeporte] = useState<Categoria | null>(deporteInicial);
  const [texto, setTexto] = useState("");
  const [paises, setPaises] = useState<string[]>([]);
  const [mes, setMes] = useState("");
  const [libre, setLibre] = useState<Libre | null>(null);
  const [extra, setExtra] = useState(0);
  const [cerca, setCerca] = useState<Cerca | null>(null);
  // La entrada escalonada es solo al llegar; al filtrar, la lista responde al instante.
  const [entrando, setEntrando] = useState(true);
  useEffect(() => { const t = setTimeout(() => setEntrando(false), 1600); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("deporte") ?? "";
    if (esCategoria(d) && eventos.some((e) => e.categoria === d)) setDeporte(d);
    const m = q.get("mes") ?? "";
    const l = { desde: q.get("desde") ?? "", hasta: q.get("hasta") ?? "" };
    if (libreValido(l, hoyISO())) setLibre(l); else if (eventos.some((e) => cae(e, m))) setMes(m);
    setTexto(q.get("buscar") ?? ""); setPaises((q.get("pais") ?? "").split(",").filter((p) => eventos.some((e) => e.pais === p)));
    const c = q.get("cerca") ?? "";
    if (/^[A-Z]{3}$/.test(c)) void cercaDe(`(${c})`).then((x) => x && setCerca(x));
  }, [eventos]);
  function aplicar(cambio: { deporte?: Categoria | null; texto?: string; paises?: string[]; mes?: string; libre?: Libre | null; cerca?: Cerca | null }) {
    const v = { deporte, texto, paises, mes, libre, cerca, ...cambio };
    // Un mes o unas fechas: lo último que se eligió.
    if (cambio.libre) v.mes = ""; else if (cambio.mes !== undefined) v.libre = null;
    setDeporte(v.deporte); setTexto(v.texto); setPaises(v.paises); setMes(v.mes); setLibre(v.libre); setCerca(v.cerca); setExtra(0);
    const q = new URLSearchParams();
    if (v.deporte && v.deporte !== deporteInicial) q.set("deporte", v.deporte);
    if (v.texto) q.set("buscar", v.texto);
    if (v.paises.length) q.set("pais", v.paises.join(","));
    if (v.mes) q.set("mes", v.mes);
    if (v.libre) { q.set("desde", v.libre.desde); q.set("hasta", v.libre.hasta); }
    if (v.cerca) q.set("cerca", v.cerca.codigo);
    window.history.replaceState({}, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
  }

  // Un deporte sin fechas no aparece; vuelve solo cuando el calendario tenga alguna.
  const deportes = useMemo(() => CATEGORIAS.filter((c) => eventos.some((e) => e.categoria === c)), [eventos]);
  const meses = useMemo(() => [...new Set(eventos.map((e) => e.inicio.slice(0, 7)))].sort(), [eventos]);
  // Los países con competencias del deporte elegido, más los que ya estén marcados.
  const opciones = useMemo(() => {
    const m = new Map<string, Pais>();
    for (const e of eventos) {
      const p = m.get(e.pais) ?? { nombre: e.pais, iso: e.iso, n: 0 };
      if ((!deporte || e.categoria === deporte) && (!mes || cae(e, mes)) && (!libre || cabe(e, libre))) p.n++;
      m.set(e.pais, p);
    }
    return [...m.values()].filter((p) => p.n > 0 || paises.includes(p.nombre)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [eventos, deporte, paises, mes, libre]);
  const distancia = useMemo(() => new Map(cerca ? eventos.filter((e) => e.lat !== undefined).map((e) => [e.slug, km(cerca.pos, [e.lat!, e.lng!])]) : []), [eventos, cerca]);
  const sinDeporte = useMemo(() => {
    const palabras = plano(texto).split(/\s+/).filter(Boolean);
    const lista = eventos.filter((e) => {
      if (cerca && !((distancia.get(e.slug) ?? Infinity) <= RADIO_KM)) return false;
      if (paises.length && !paises.includes(e.pais)) return false;
      if (mes && !cae(e, mes)) return false;
      if (libre && !cabe(e, libre)) return false;
      const donde = plano(`${e.nombre} ${e.ciudad} ${e.pais} ${ETIQUETA_CATEGORIA[e.categoria]}`);
      return palabras.every((p) => donde.includes(p));
    });
    // Por franjas de 50 km: dentro de cada una sigue el orden por fecha.
    const franja = (e: EventoResumen) => { const d = distancia.get(e.slug)!; return d < 30 ? 0 : Math.ceil(d / 50); };
    return cerca ? lista.sort((a, b) => franja(a) - franja(b)) : lista;
  }, [eventos, texto, paises, mes, libre, cerca, distancia]);
  const nota = (e: EventoResumen) => { const d = distancia.get(e.slug); return cerca && d !== undefined ? (d < 30 ? "en tu ciudad" : `a ${Math.round(d / 10) * 10} km`) : libre && (e.inicio < libre.desde || e.fin > libre.hasta) ? "revisa qué día te toca" : undefined; };
  const lista = deporte ? sinDeporte.filter((e) => e.categoria === deporte) : sinDeporte;

  const escondido = deporte && !A_LA_VISTA.includes(deporte) ? deporte : null;

  const sinFiltros = deporte === deporteInicial && !texto && !paises.length && !mes && !libre && !cerca;
  // La patrocinada va solo en la lista sin filtrar: a quien busca algo concreto no se le pone nada delante.
  const pagada = sinFiltros ? eventos.find((e) => e.slug === destacada) : undefined;
  const visibles = extra + (sinFiltros ? DE_ENTRADA : PAGINA);
  // Las filas acompañan a quien explora o no encontró nada; con resultados, estorban.
  const filas = useMemo(() => deportes.filter((c) => c !== deporteInicial).map((c) => ({ c, lista: eventos.filter((e) => e.categoria === c).slice(0, EN_FILA) })), [deportes, deporteInicial, eventos]);

  // Solo con un deporte o un país elegido: un aviso de todo sería ruido.
  const filtro: Filtro = { deportes: deporte ? [deporte] : [], paises: [...new Set(eventos.filter((e) => paises.includes(e.pais)).map((e) => e.iso))], meses: mes ? [Number(mes.slice(5))] : libre ? mesesDeLibre(libre) : [] };
  const avisar = conAvisos && !texto && (deporte || paises.length > 0) && <AvisameNuevas filtro={filtro} resumen={describir(filtro)} />;

  return (<>
    <div className="care-hero">{cabecera}<div className="care-glass"><h2 className="care-scene-title">Próximas competencias</h2><div className="care-calendar">
      <div className="care-filters">
        <label className="care-search">
          <span className="sr-only">Busca por competencia o ciudad</span>
          <Search size={20} aria-hidden="true" />
          <input type="search" value={texto} onChange={(e) => aplicar({ texto: e.target.value })} placeholder="Buscar" />
        </label>
        <Selector titulo="Fecha" vacio="Cualquier fecha" propio={libre ? rangoFechas(libre.desde, libre.hasta).replace(/ \d{4}/g, "") : undefined} extra={(cerrar) => <FechasLibres valor={libre} onCambio={(l) => { aplicar({ libre: l }); cerrar(); }} />} valor={mes} onCambio={(m) => aplicar({ mes: m })} opciones={meses.map((m) => ({ valor: m, nombre: nombreMes(m), corto: nombreMes(m).replace(/^(\S{3})\S*/, "$1") }))} />
        <Paises paises={opciones} elegidos={paises} total={lista.length} onCambio={(p) => aplicar({ paises: p })} />
      </div>

      <div className="care-sports" role="group" aria-label="Deporte">
        <button type="button" aria-pressed={!deporte} onClick={() => aplicar({ deporte: null })}>Todos</button>
        {deportes.filter((c) => A_LA_VISTA.includes(c)).map((c) => (
          <button key={c} type="button" aria-pressed={deporte === c} onClick={() => aplicar({ deporte: c })}>
            <IconoDeporte deporte={c} size={18} /> {ETIQUETA_CATEGORIA[c]}
          </button>
        ))}
        {deportes.some((c) => !A_LA_VISTA.includes(c)) && (
          <Panel titulo="Deportes" className="care-sports-more" marcado={Boolean(escondido)} boton={escondido ? <><IconoDeporte deporte={escondido} size={18} /> {ETIQUETA_CATEGORIA[escondido]}</> : <><Plus size={18} aria-hidden="true" /> Ver más</>}>
            {(cerrar) => (
              <div className="care-options">
                <Opcion ancha elegida={!deporte} onClick={() => { aplicar({ deporte: null }); cerrar(); }}>Todos los deportes</Opcion>
                {deportes.map((c) => <Opcion key={c} elegida={deporte === c} onClick={() => { aplicar({ deporte: c }); cerrar(); }}><IconoDeporte deporte={c} size={20} /> {ETIQUETA_CATEGORIA[c]}</Opcion>)}
              </div>
            )}
          </Panel>
        )}
      </div>

      <div className="care-cerca-fila"><CercaDeTi cerca={cerca} onCambio={(c) => aplicar({ cerca: c })} /></div>

      <p className="sr-only care-count-line" role="status">
        {lista.length === 1 ? "1 competencia" : `${lista.length} competencias`}
      </p>
      {lista.length ? (
        <>
          {pagada && <div className="care-patrocinada" onClick={() => contar("destacada", pagada.slug)}><p>Patrocinado</p><TarjetaEvento evento={pagada} /></div>}
          <ul className={`care-event-list${entrando ? " entrando" : ""}`}>{lista.slice(0, visibles).map((e, i) => <li key={e.slug} style={{ "--i": i } as React.CSSProperties}><TarjetaEvento evento={e} nota={nota(e)} /></li>)}</ul>
          {(lista.length > visibles || avisar) && <div className="care-more">{lista.length > visibles && <button type="button" className="care-button care-button-secondary" onClick={() => setExtra(extra + PAGINA)}>Ver más</button>}{avisar}</div>}
        </>
      ) : (
        <div className="care-panel care-empty">
          <h3>No hay competencias así</h3>
          <button type="button" className="care-button" onClick={() => aplicar({ deporte: null, texto: "", paises: [], mes: "", libre: null, cerca: null })}>Ver todas</button>
          {avisar}
        </div>
      )}
    </div></div></div>
    {(sinFiltros || !lista.length) && filas.map(({ c, lista }) => <FilaDeporte key={c} deporte={c} eventos={lista} />)}
  </>);
}
