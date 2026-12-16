import type { Metadata } from "next";
import { PaginaCalendario } from "@/components/eventos/PaginaCalendario";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: SITE_URL } };

export default function Page() {
  return <PaginaCalendario titulo="Próximas competencias" />;
}
