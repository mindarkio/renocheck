import { permanentRedirect } from "next/navigation";

/** The upload page moved to /quote. 308 keeps the method and is permanent, like 301. */
export default function QuoteUploadRedirect(): never {
  permanentRedirect("/quote");
}
