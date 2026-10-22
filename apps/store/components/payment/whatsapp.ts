/** A wa.me link to the store with a prefilled message, or null until NEXT_PUBLIC_WHATSAPP is set. */
export function whatsappLink(message: string): string | null {
  const number = process.env.NEXT_PUBLIC_WHATSAPP
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null
}
