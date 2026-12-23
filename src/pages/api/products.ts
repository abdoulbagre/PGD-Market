import type { APIRoute } from "astro";
import { ChariowError, getBookPage, getPublicError } from "../../lib/chariow";
import { productsRouteResponseSchema } from "../../lib/chariow-schemas";

const noIndexHeaders = { "X-Robots-Tag": "noindex, nofollow" };

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor") ?? undefined;

  if (cursor && (cursor.length > 1024 || cursor.trim() !== cursor)) {
    return Response.json(
      { error: "Le curseur de pagination est invalide." },
      { status: 400, headers: noIndexHeaders },
    );
  }

  try {
    const page = await getBookPage(cursor);
    const result = productsRouteResponseSchema.parse(page);
    return Response.json(result, {
      headers: {
        ...noIndexHeaders,
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    if (!(error instanceof ChariowError)) {
      throw error;
    }

    const publicError = getPublicError(error);
    return Response.json(
      { error: publicError.message },
      {
        status: publicError.status,
        headers: { ...noIndexHeaders, "Cache-Control": "no-store" },
      },
    );
  }
};
