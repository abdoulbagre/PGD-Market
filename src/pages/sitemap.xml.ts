import type { APIRoute } from "astro";
import { createSitemapResponse } from "../lib/sitemap";

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    return new Response("Le domaine canonique du site est indisponible.", {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  return createSitemapResponse(site);
};
