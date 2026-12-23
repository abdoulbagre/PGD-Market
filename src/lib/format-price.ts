const frenchNumberFormat = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 20,
});

export function formatProductPrice(value: number, currency: string): string {
  const amount = frenchNumberFormat.format(value);
  const currencyCode = currency.trim();
  const currencyLabel =
    currencyCode.toUpperCase() === "XOF" ? "FCFA" : currencyCode;

  return `${amount} ${currencyLabel}`;
}
