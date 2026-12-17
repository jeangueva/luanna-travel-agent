import { permanentRedirect } from "next/navigation";

/** El calendario completo es la portada. */
export default function Page() {
  permanentRedirect("/");
}
