"use client";
import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { codigoDe } from "@/lib/aeropuertos";
import { nochesAntes, ventanaEstadia } from "@/lib/afiliados";
import { ficha } from "@/lib/clics";
import { hoyISO, rangoFechas } from "@/lib/fechas";
import { costoPorPersona } from "@/lib/hotel";
import type { Vuelos } from "@/lib/precios";
import { CiudadSalida } from "./CiudadSalida";
import { Panel } from "./Panel";
import type { EventoResumen } from "./TarjetaEvento";

const ORIGEN = "luanna-origen", MAX = 12;
const dolares = (n: number) => `US$\u00a0${n.toLocaleString("es-PE")}`;

/** Se calcula solo al abrirlo: nadie carga precios que no pidió ver. */
export function Presupuesto({ lista }: { lista: EventoResumen[] }) {
  return <Panel titulo="Presupuesto de tus carreras" className="care-button" boton={<><Wallet size={18} aria-hidden="true" /> Presupuesto</>}>{() => <Cuentas lista={lista.slice(0, MAX)} recortada={lista.length > MAX} />}</Panel>;
}

function Cuentas({ lista, recortada }: { lista: EventoResumen[]; recortada: boolean }) {
  const [origen, setOrigen] = useState(""), [precios, setPrecios] = useState<Record<string, number | null>>({}), [buscando, setBuscando] = useState(false);
  useEffect(() => { try { setOrigen(localStorage.getItem(ORIGEN) ?? ""); } catch { /* Se escribe aquí. */ } }, []);
  const codigo = codigoDe(origen);
  const viajes = lista.map((e) => { const v = ventanaEstadia(e.inicio, e.fin, nochesAntes(e)), hoy = hoyISO(); return { e, llegada: v.checkin < hoy ? hoy : v.checkin, salida: v.checkout }; });
  useEffect(() => {
    setPrecios({});
    if (!codigo) return;
    try { localStorage.setItem(ORIGEN, origen); } catch { /* Solo es una comodidad. */ }
    const corte = new AbortController();
    setBuscando(true);
    void ficha().then((f) => Promise.all(viajes.filter(({ e }) => e.aeropuerto && e.aeropuerto.codigo !== codigo).map(async ({ e, llegada, salida }) => {
      try {
        const r = await fetch(`/api/precio?${new URLSearchParams({ slug: e.slug, origen: codigo, ida: llegada, vuelta: salida })}`, { signal: corte.signal, headers: { "X-Ficha": f } });
        const d = r.ok ? (await r.json()) as Vuelos : null, usd = d?.vuelos[0]?.usd ?? d?.desde ?? null;
        if (!corte.signal.aborted) setPrecios((p) => ({ ...p, [e.slug]: usd }));
      } catch { /* Sin precio, se dice. */ }
    }))).finally(() => { if (!corte.signal.aborted) setBuscando(false); });
    return () => corte.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo]);
  const filas = viajes.map(({ e, llegada, salida }) => ({ e, local: Boolean(codigo) && e.aeropuerto?.codigo === codigo, c: costoPorPersona({ ciudad: e.ciudad, iso: e.iso, llegada, salida, personas: 1, vuelo: precios[e.slug] ?? null }) }))
    .map((f) => (f.local ? { ...f, c: { ...f.c, hotel: 0, total: 0 } } : f));
  const sinVuelo = filas.filter((f) => !f.local && f.c.vuelo === null).length;
  return (
    <div className="care-presupuesto">
      <CiudadSalida valor={origen} onCambio={setOrigen} error="" />
      <p className="care-costo-total" role="status"><strong>~{dolares(filas.reduce((a, f) => a + f.c.total, 0))}</strong> {buscando ? "buscando vuelos…" : sinVuelo === filas.length ? "en hoteles, sin vuelos" : sinVuelo ? `faltan los vuelos de ${sinVuelo}` : "en hoteles y vuelos"}</p>
      <dl className="care-datos">{filas.map(({ e, c, local }) => (
        <div key={e.slug}><dt>{e.nombre}<small>{rangoFechas(e.inicio, e.fin)} · {local ? "en tu ciudad" : c.vuelo === null ? `hotel, ${c.noches} ${c.noches === 1 ? "noche" : "noches"}` : `vuelo ${dolares(c.vuelo)} y hotel`}</small></dt><dd>{local ? "—" : `~${dolares(c.total)}`}</dd></div>
      ))}</dl>
      <p className="care-helper">{recortada && `Son tus próximas ${MAX} carreras. `}Por persona, viajando solo. No incluye inscripción, comidas ni traslados. El hotel es un precio típico de un hotel sencillo y los vuelos son precios vistos hace poco: pueden cambiar.</p>
    </div>
  );
}
