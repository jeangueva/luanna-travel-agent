"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { ASPECTOS, MINIMO, validarEstrellas, type Aspecto, type Resumen } from "@/lib/notas";
import { VentanaAviso } from "./Avisame";

const uno = (n: number) => n.toFixed(1).replace(".", ",");

function Estrellas({ nombre, titulo, valor, onCambio }: { nombre: string; titulo: string; valor: number; onCambio: (n: number) => void }) {
  return (
    <fieldset className="care-estrellas"><legend>{titulo}</legend><div>{[1, 2, 3, 4, 5].map((n) => (
      <label key={n} data-llena={n <= valor || undefined}><input type="radio" name={nombre} checked={valor === n} onChange={() => onCambio(n)} aria-label={n === 1 ? "1 estrella" : `${n} estrellas`} /><Star size={24} aria-hidden="true" /></label>
    ))}</div></fieldset>
  );
}

/** El promedio de quienes ya la corrieron, de cualquier año, y el botón para calificar. */
export function Notas({ slug, nombre, paso, resumen, conCorreo }: { slug: string; nombre: string; paso: boolean; resumen: Resumen | null; conCorreo: boolean }) {
  const [v, setV] = useState<Record<Aspecto, number>>({ organizacion: 0, recorrido: 0, hidratacion: 0 });
  const hay = resumen && resumen.n >= MINIMO;
  if (!hay && !conCorreo) return null;
  // Antes de la carrera, y sin promedio que mostrar, basta una línea: aquí se viene a decidir el viaje.
  const linea = !hay && !paso;
  return (
    <section className="care-notas" data-linea={linea || undefined} aria-labelledby="notas">
      <h2 id="notas">{hay ? "Lo que dicen quienes la corrieron" : paso ? "¿La corriste?" : "¿Ya la corriste?"}</h2>
      {hay ? <>
        <p className="care-notas-general"><Star size={22} aria-hidden="true" /><strong>{uno(resumen.general)}</strong> de 5 · {resumen.n} calificaciones</p>
        <dl>{ASPECTOS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{uno(resumen[k])}</dd></div>)}</dl>
      </> : !linea && <p>Tu calificación ayuda a otros a elegir. El promedio aparece desde {MINIMO} calificaciones.</p>}
      {conCorreo && <VentanaAviso url="/api/notas" boton={linea ? "Califícala" : "Calificar"} className={linea ? "care-link" : undefined} icono={!linea && <Star size={18} aria-hidden="true" />} titulo="Califica la carrera" tituloListo="Falta un paso" enviarTexto="Enviar" cuerpo={() => ({ slug, ...validarEstrellas(v) })}
        explicacion={<><p>{nombre}</p>{ASPECTOS.map(([k, t]) => <Estrellas key={k} nombre={k} titulo={t} valor={v[k]} onCambio={(n) => setV((x) => ({ ...x, [k]: n }))} />)}<p className="care-helper">Te enviamos un correo para confirmarla. Así cada persona cuenta una vez. Tu correo no se muestra.</p></>}
        listo={(correo) => <><p>Abre el correo que enviamos a <strong>{correo}</strong> y publica tu calificación.</p><p className="care-helper">Puede tardar unos minutos. Si no lo ves, mira en no deseados.</p></>} />}
    </section>
  );
}
