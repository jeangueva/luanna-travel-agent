import type { Categoria } from "./eventos-types";
import { CERROS, paletaDe } from "./paletas";

/** Colores de la cinta, por país. Sin el país en la lista, la cinta va en los colores de Luanna. */
const CINTAS: Record<string, string[]> = Object.fromEntries(`
AD 10069f fedd00 d50032|AE 00732f ffffff c8102e|AR 74acdf ffffff 74acdf|AT c8102e ffffff c8102e|AU 012169 ffffff e4002b|BE 2d2926 fdda24 ef3340|BG ffffff 00966e d62612|BO d52b1e f9e300 007934
BR 009739 fedd00 012169|CA d80621 ffffff d80621|CH da291c ffffff da291c|CL 0039a6 ffffff d52b1e|CN de2910 ffde00 de2910|CO fcd116 003893 ce1126|CR 002b7f ffffff ce1126|CY ffffff d57800 4e5b31
CZ ffffff d7141a 11457e|DE 2d2926 dd0000 ffce00|DK c8102e ffffff c8102e|EC ffdd00 034ea2 ed1c24|ES c60b1e ffc400 c60b1e|FI ffffff 003580 ffffff|FR 002395 ffffff ed2939|GB 012169 ffffff c8102e
GR 0d5eaf ffffff 0d5eaf|GT 4997d0 ffffff 4997d0|HK de2910 ffffff de2910|HR ff0000 ffffff 171796|ID ce1126 ffffff ce1126|IN ff9933 ffffff 138808|IT 009246 ffffff ce2b37|JP ffffff bc002d ffffff
KR cd2e3a ffffff 0047a0|LV 9e3039 ffffff 9e3039|MT ffffff cf142b ffffff|MV d21034 007e3a d21034|MX 006847 ffffff ce1126|MY 010066 ffcc00 cc0001|NL ae1c28 ffffff 21468b|NO ba0c2f ffffff 00205b
NZ 012169 ffffff c8102e|PA da121a ffffff 072357|PE d91023 ffffff d91023|PH 0038a8 fcd116 ce1126|PL ffffff dc143c ffffff|PR ed0000 ffffff 0050f0|PT 046a38 ffe900 da291c|PY d52b1e ffffff 0038a8
RO 002b7f fcd116 ce1126|SE 006aa7 fecc00 006aa7|SG ed2939 ffffff ed2939|SI ffffff 005da4 ed1c24|SK ffffff 0b4ea2 ee1c25|TH a51931 ffffff 2d2a4a|TR e30a17 ffffff e30a17|TW fe0000 ffffff 000095
US 3c3b6e ffffff b22234|UY 0038a8 ffffff fcd116|VE ffcc00 00247d cf142b|VN da251d ffff00 da251d|ZA 007749 ffb81c e03c31`
  .trim().split(/[|\n]/).map((l) => { const [iso, ...c] = l.split(" "); return [iso, c.map((x) => `#${x}`)]; }));
export const cintaDe = (iso: string): string[] => CINTAS[iso] ?? ["#3b2116", "#f6ede2", "#d4612f"];

/** Dibujo de 200×260: cinta con los colores del país y, en el centro, el paisaje del deporte. Solo constantes de este archivo y de paletas.ts. */
export function medallaSvg(deporte: Categoria, iso: string, id = "m"): string {
  const p = paletaDe(deporte), c = cintaDe(iso);
  const cinta = c.map((color, i) => `<path fill="${color}" d="M${58 + i * 28} 0h28v118h-28z"/>`).join("");
  return `<defs><linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7e3ae"/><stop offset=".5" stop-color="#d9a648"/><stop offset="1" stop-color="#a8742a"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.cielo[0]}"/><stop offset="1" stop-color="${p.cielo[3]}"/></linearGradient><clipPath id="${id}c"><circle cx="100" cy="176" r="62"/></clipPath></defs>`
    + `<g>${cinta}<path d="M58 0v118M142 0v118" stroke="#2a1a12" stroke-opacity=".18"/></g><rect x="84" y="98" width="32" height="20" rx="8" fill="url(#${id}o)"/>`
    + `<circle cx="100" cy="176" r="78" fill="url(#${id}o)"/><circle cx="100" cy="176" r="66" fill="#8a5c1f" fill-opacity=".45"/>`
    + `<g clip-path="url(#${id}c)"><path fill="url(#${id}s)" d="M38 114h124v124H38z"/><circle cx="116" cy="158" r="19" fill="#fff6e0"/><g transform="translate(-62 150) scale(.225 .16)">${CERROS.map((d, i) => `<path fill="${p.cerros[i][0]}" d="${d}"/>`).join("")}</g></g>`;
}
