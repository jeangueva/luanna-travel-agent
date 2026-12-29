import { useId } from "react";
import type { Categoria } from "@/lib/eventos-types";
import { medallaSvg } from "@/lib/medalla";

/** Cinta con los colores del país y el paisaje del deporte. `medallaSvg` solo usa constantes. */
export function Medalla({ deporte, iso, alto = 64 }: { deporte: Categoria; iso: string; alto?: number }) {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return <svg className="care-medalla" viewBox="0 0 200 260" height={alto} width={alto * 200 / 260} aria-hidden="true" dangerouslySetInnerHTML={{ __html: medallaSvg(deporte, iso, id) }} />;
}
