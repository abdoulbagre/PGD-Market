import type { APIRoute } from "astro";
import { ChariowError, createCheckout, getPublicError } from "../../lib/chariow";
import { checkoutInputSchema } from "../../lib/checkout-schemas";

function errorResponse(message: string, status: number): Response {
  return Response.json(
    { status: "error", error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}

export const POST: APIRoute = async ({ request }) => {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return errorResponse("La requête ne provient pas de ce site.", 403);
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return errorResponse("Le format de la requête doit être JSON.", 415);
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return errorResponse("La requête est trop volumineuse.", 413);
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 4096) {
      return errorResponse("La requête est trop volumineuse.", 413);
    }
    body = JSON.parse(rawBody);
  } catch {
    return errorResponse("La requête JSON est invalide.", 400);
  }

  const parsed = checkoutInputSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "Vérifiez votre adresse e-mail, vos coordonnées et le code pays du téléphone.",
      400,
    );
  }

  try {
    const result = await createCheckout(parsed.data);
    return Response.json(result, {
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    if (!(error instanceof ChariowError)) {
      throw error;
    }

    const publicError = getPublicError(error);
    return errorResponse(publicError.message, publicError.status);
  }
};
