import { describe, expect, it } from "vitest";
import {
  descriptionBlocks,
  descriptionText,
  publicBookName,
  publicCategoryLabel,
} from "./product-content";

describe("product content helpers", () => {
  it("extracts plain text from real descriptions for metadata", () => {
    expect(descriptionText("<p>Un guide&nbsp;pratique &amp; utile.</p>")).toBe(
      "Un guide pratique & utile.",
    );
  });

  it("preserves paragraphs and list structure for product pages", () => {
    expect(
      descriptionBlocks("<p>Introduction</p><li>Premier point</li><li>Second point</li>"),
    ).toEqual([
      { type: "paragraph", text: "Introduction" },
      { type: "list", items: ["Premier point", "Second point"] },
    ]);
  });

  it("uses the existing storefront labels without inventing product data", () => {
    expect(publicBookName("Guide Chariow.com")).toBe("Guide");
    expect(publicCategoryLabel("education_and_learning", "Education & Learning")).toBe(
      "Éducation et apprentissage",
    );
    expect(publicCategoryLabel("other", "Other")).toBe("Other");
  });
});
