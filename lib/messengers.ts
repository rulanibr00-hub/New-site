export type MessengerHandles = { whatsapp: string; telegram: string; instagram: string };

function withText(url: string, message?: string) {
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}

export function whatsappDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trimStart().startsWith("+")) return digits;
  if (/^0[1-9]\d{8}$/.test(digits)) return `996${digits.slice(1)}`;
  return digits.replace(/^00/, "");
}

export function whatsappUrl(phone: string, message?: string) {
  return withText(`https://wa.me/${whatsappDigits(phone)}`, message);
}

export function telegramUrl(username: string, message?: string) {
  return withText(`https://t.me/${username}`, message);
}

export function instagramUrl(username: string) {
  return `https://instagram.com/${username}`;
}

export function hasMessenger({ whatsapp, telegram }: MessengerHandles) {
  return Boolean(whatsapp || telegram);
}
