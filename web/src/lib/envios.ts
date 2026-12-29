import { createHash } from "node:crypto";
import { buzon } from "./avisos";

/** Para que nadie use un formulario para molestar a otro ni agote los correos del día. Tope entre todos los formularios (ver migrations/012_calendario_envios.sql). */
export const POR_DIA = 80, POR_BUZON = 8;
/** Basta para contar por buzón sin guardar el correo. */
export const huella = (correo: string) => createHash("sha256").update(buzon(correo)).digest("hex");
