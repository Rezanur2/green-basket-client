export function normalizePhoneDigits(phone: string) {
  return phone.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
}
