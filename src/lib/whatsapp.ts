export const WHATSAPP_PHONE = "22657615566";
export const WHATSAPP_DISPLAY_PHONE = "+226 57 61 55 66";

export function createWhatsAppUrl(message?: string): string {
  const url = new URL(`https://wa.me/${WHATSAPP_PHONE}`);
  if (message) {
    url.searchParams.set("text", message);
  }
  return url.toString();
}
