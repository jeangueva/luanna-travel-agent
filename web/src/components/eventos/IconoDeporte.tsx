import { Bike, Dumbbell, Footprints, Medal, Mountain, Waves } from "lucide-react";
import type { Categoria } from "@/lib/eventos-types";

const ICONO = { running: Footprints, trail: Mountain, natacion: Waves, ciclismo: Bike, triatlon: Medal, duatlon: Medal, acuatlon: Waves, acuabike: Bike, hyrox: Dumbbell } satisfies Record<Categoria, unknown>;

export function IconoDeporte({ deporte, size = 24 }: { deporte: Categoria; size?: number }) {
  const Icono = ICONO[deporte];
  return <Icono size={size} aria-hidden="true" />;
}
