import {
  ChariowError,
  getBookPage,
  getPublicError,
  isEligibleCatalogProduct,
  type ProductPage,
} from "./chariow";

type GetProductPage = (cursor?: string) => Promise<ProductPage>;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function errorResponse(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function createSitemapResponse(
  site: URL,
  getPage: GetProductPage = getBookPage,
): Promise<Response> {
  if (site.protocol !== "https:" || site.username || site.password) {
    return errorResponse(500, "Le domaine canonique du site est invalide.");
  }

  const urls = new Set([new URL("/", site).href]);
  const seenCursors = new Set<string>();
  let cursor: string | undefined;

  try {
    while (true) {
      const page = await getPage(cursor);

      for (const product of page.products.filter(isEligibleCatalogProduct)) {
        urls.add(
          new URL(`/produits/${encodeURIComponent(product.id)}`, site).href,
        );
      }

      const nextCursor = page.nextCursor;
      if (!nextCursor) {
        break;
      }
      if (seenCursors.has(nextCursor)) {
        throw new ChariowError("invalid_response");
      }

      seenCursors.add(nextCursor);
      cursor = nextCursor;
    }

    const urlEntries = [...urls]
      .map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`)
      .join("\n");
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      urlEntries,
      "</urlset>",
    ].join("\n");

    return new Response(xml, {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
        "Content-Type": "application/xml; charset=utf-8",
      },
    });
  } catch (error) {
    if (!(error instanceof ChariowError)) {
      throw error;
    }

    const publicError = getPublicError(error);
    return errorResponse(publicError.status, publicError.message);
  }
}
