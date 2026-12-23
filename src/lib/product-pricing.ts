import { formatProductPrice } from "./format-price";
import type { ChariowProduct } from "./chariow-schemas";

export function getProductPromotion(book: ChariowProduct): {
  referencePrice: string;
  discount: string;
} | null {
  const reference = book.pricing.price;
  const current = book.pricing.current_price;
  const discount = book.pricing.price_off?.trim();

  if (
    book.is_free ||
    !reference ||
    reference.value === null ||
    reference.currency !== current.currency ||
    reference.value <= current.value ||
    !discount ||
    !/^\d+(?:[.,]\d+)?%$/.test(discount)
  ) {
    return null;
  }

  return {
    referencePrice: formatProductPrice(reference.value, reference.currency),
    discount,
  };
}
