import { describe, expect, it } from "vitest";
import { formatProductPrice } from "./format-price";

describe("formatProductPrice", () => {
  it("places FCFA after French-grouped XOF amounts", () => {
    expect(formatProductPrice(3999, "XOF")).toBe("3\u202f999 FCFA");
    expect(formatProductPrice(2999, "XOF")).toBe("2\u202f999 FCFA");
  });

  it("keeps other currency codes after the amount", () => {
    expect(formatProductPrice(1234.5, "EUR")).toBe("1\u202f234,5 EUR");
  });
});
