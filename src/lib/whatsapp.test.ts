import { describe, expect, it } from "vitest";
import {
  createWhatsAppUrl,
  WHATSAPP_DISPLAY_PHONE,
  WHATSAPP_PHONE,
} from "./whatsapp";

describe("WhatsApp contact", () => {
  it("uses the official wa.me number", () => {
    expect(WHATSAPP_PHONE).toBe("22657615566");
    expect(WHATSAPP_DISPLAY_PHONE).toBe("+226 57 61 55 66");
    expect(createWhatsAppUrl()).toBe("https://wa.me/22657615566");
  });

  it("encodes a product question without changing the contact number", () => {
    const url = new URL(
      createWhatsAppUrl("Bonjour, j’ai une question sur : Mon livre."),
    );

    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/22657615566");
    expect(url.searchParams.get("text")).toBe(
      "Bonjour, j’ai une question sur : Mon livre.",
    );
  });
});
