import { jsonError, sameOrigin } from "@/lib/utils";

/**
 * Legacy “request acquisition / quote” endpoint.
 * Priced works are purchased directly via /api/purchase (address → shipping → pay).
 * Customizations of existing works use the commission wizard at /works/[slug]/customize.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  return jsonError(
    "Acquisition requests are no longer used. Purchase priced works on the artwork page, or submit a customization request to tailor an existing piece.",
    410,
  );
}
