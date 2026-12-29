import type { Resumen } from "./anio";
import { enDatos, fondoVertical } from "./fondo";
import { medallaSvg } from "./medalla";

const TINTA = "#2a1a12", SUAVE = "#4a382d", MAX = 6;
const cargar = (src: string) => new Promise<HTMLImageElement>((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => no(new Error("dibujo")); i.src = src; });

/** La misma imagen vertical de las otras, dibujada en el navegador. */
export async function dibujarAnio(r: Resumen): Promise<Blob> {
  const lienzo = document.createElement("canvas"); lienzo.width = 1080; lienzo.height = 1920;
  const c = lienzo.getContext("2d")!, letra = getComputedStyle(document.body).fontFamily;
  const muestra = r.lista.slice(0, MAX), columnas = Math.min(3, muestra.length), filas = Math.ceil(muestra.length / 3);
  const [fondo, ...medallas] = await Promise.all([
    cargar(fondoVertical(r.deporte, true)),
    ...muestra.map((x, i) => cargar(enDatos(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" width="400" height="520">${medallaSvg(x.categoria, x.iso, `m${i}`)}</svg>`))),
  ]);
  await Promise.all([400, 500].map((p) => document.fonts.load(`${p} 80px ${letra}`)));
  const texto = (t: string, x: number, y: number, tam: number, peso = 400, color = TINTA, ancho = 900, linea: CanvasTextAlign = "left") => {
    c.fillStyle = color; c.textAlign = linea; c.font = `${peso} ${tam}px ${letra}`;
    let s = t; while (s.length > 4 && c.measureText(s).width > ancho) s = `${s.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    c.fillText(s, x, y);
  };
  c.drawImage(fondo, 0, 0, 1080, 1920);
  texto("luanna.app", 90, 170, 52, 500);
  texto(`Mi ${r.anio}`, 90, 370, 170, 500);
  texto("en carreras", 90, 460, 72, 400, SUAVE);
  ([[r.carreras, "carrera", "carreras"], [r.paises, "país", "países"], [r.deportes, "deporte", "deportes"]] as const).forEach(([n, uno, varios], i) => {
    texto(String(n), 90 + i * 310, 670, 150, 500); texto(n === 1 ? uno : varios, 90 + i * 310, 730, 44, 400, SUAVE);
  });
  const alto = filas > 1 ? 270 : 380, ancho = alto * 200 / 260, paso = 310;
  medallas.forEach((m, i) => {
    const fila = Math.floor(i / 3), enFila = Math.min(columnas, muestra.length - fila * 3), x = 540 + ((i % 3) - (enFila - 1) / 2) * paso, y = 830 + fila * (alto + 100);
    c.drawImage(m, x - ancho / 2, y, ancho, alto);
    texto(muestra[i].ciudad, x, y + alto + 50, 38, 500, TINTA, paso - 30, "center");
  });
  if (r.lista.length > MAX) texto(`y ${r.lista.length - MAX} más`, 540, 830 + filas * (alto + 100) + 40, 42, 400, SUAVE, 900, "center");
  return new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error("imagen"))), "image/png"));
}
