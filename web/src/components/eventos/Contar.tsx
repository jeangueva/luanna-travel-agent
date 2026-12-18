"use client";
import { useEffect, type AnchorHTMLAttributes } from "react";
import { contar, type Accion } from "@/lib/clics";

/** Cuenta la visita a la página. */
export function ContarVisita({ accion, slug }: { accion: Accion; slug?: string }) {
  useEffect(() => contar(accion, slug), [accion, slug]);
  return null;
}

export function EnlaceContado({ accion, slug, ...resto }: { accion: Accion; slug: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...resto} onClick={() => contar(accion, slug)} />;
}
