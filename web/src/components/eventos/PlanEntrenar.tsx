"use client";
import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { crearPlan, METAS, NIVELES, type Nivel } from "@/lib/entrenamiento";
import { fechaCorta, rangoFechas } from "@/lib/fechas";

const TIPO = { sube: "", descarga: "Más ligera", afloja: "Aflojas", carrera: "Semana de la carrera" } as const;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const diaSemana = (iso: string) => DIAS[new Date(`${iso}T12:00:00Z`).getUTCDay()];

export function PlanEntrenar({ slug, nombre, inicio, hoy, metas }: { slug: string; nombre: string; inicio: string; hoy: string; metas: string[] }) {
  const [meta, setMeta] = useState(metas.length < 4 && !metas[0].endsWith("trail") ? metas[metas.length - 1] : metas[0]), [nivel, setNivel] = useState<Nivel>("empiezo");
  const plan = crearPlan({ carrera: inicio, nombre, meta, nivel, hoy });
  return (
    <div className="care-calendar care-plan">
      <fieldset><legend>¿Qué distancia vas a correr?</legend><div className="care-elegir">{metas.map((m) => <button key={m} type="button" aria-pressed={m === meta} onClick={() => setMeta(m)}>{METAS[m].nombre}</button>)}</div></fieldset>
      <fieldset><legend>¿Cómo estás hoy?</legend><div className="care-elegir">{NIVELES.map(([v, t]) => <button key={v} type="button" aria-pressed={v === nivel} onClick={() => setNivel(v)}>{t}</button>)}</div></fieldset>
      {!plan ? <p className="care-notice">Falta muy poco para armar un plan. Corre suave, duerme bien y llega descansado.</p> : <>
        <p className="care-plan-resumen" role="status"><strong>{plan.semanas.length} semanas</strong>, desde el {fechaCorta(plan.semanas[0].desde)}.{plan.corto && !plan.insuficiente && ` Lo ideal son ${plan.meta.semanas}: si no llevas tiempo corriendo, piensa en una distancia más corta.`}</p>
        {plan.insuficiente && <p className="care-notice">Este tiempo no alcanza para preparar {plan.meta.nombre} desde tu nivel: lo ideal son {plan.meta.semanas} semanas. Úsalo solo si ya corres distancias parecidas; si no, elige una más corta u otra carrera.</p>}
        <a className="care-button" href={`/api/entrenar?${new URLSearchParams({ c: slug, meta, nivel })}`} download={`entrenar-${slug}.ics`}><CalendarPlus size={18} aria-hidden="true" /> Pasarlo a mi calendario</a>
        <ol>{plan.semanas.map((s, i) => (
          <li key={s.numero}><details open={i === 0}><summary><span><strong>Semana {s.numero}</strong><small>{rangoFechas(s.desde, s.hasta)}</small></span>{TIPO[s.tipo] ? <b>{TIPO[s.tipo]}</b> : <b>Larga: {s.larga} km</b>}</summary>
            <ul>{s.sesiones.map((x) => <li key={x.fecha}><small>{diaSemana(x.fecha)} {Number(x.fecha.slice(8))}</small><div><strong>{x.titulo}</strong><p>{x.detalle}</p></div></li>)}</ul>
          </details></li>
        ))}</ol>
      </>}
      <p className="care-helper">Es un plan general para terminar bien, no reemplaza a un entrenador. Los otros días, descansa o haz fuerza suave. Si tienes una lesión o una condición de salud, consulta antes a un médico; si algo duele, para.</p>
    </div>
  );
}
