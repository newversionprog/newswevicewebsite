export interface EnquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  district: string;
  preferredDate: string;
  serviceType: string;
  notes: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof EnquiryPayload, string>>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d][\d\s\-()]{7,18}$/;

export function validateEnquiry(input: EnquiryPayload): ValidationResult {
  const errors: Partial<Record<keyof EnquiryPayload, string>> = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }

  if (!input.email.trim() || !EMAIL_REGEX.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.phone.trim() || !PHONE_REGEX.test(input.phone.trim())) {
    errors.phone = 'Please enter a valid contact phone number (e.g. +92 300 0000000).';
  }

  if (!input.district.trim()) {
    errors.district = 'Please select or enter your preferred Karachi area.';
  }

  if (!input.preferredDate.trim()) {
    errors.preferredDate = 'Please select a preferred date for your arrangement.';
  }

  if (!input.serviceType.trim()) {
    errors.serviceType = 'Please choose an arrangement category.';
  }

  if (!input.notes.trim() || input.notes.trim().length < 10) {
    errors.notes = 'Please include a short note about timing or venue preferences (10+ characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatEnquiryReference(input: EnquiryPayload, timestamp = Date.now()): {
  referenceCode: string;
  summaryLine: string;
} {
  const suffix = String(timestamp).slice(-5);
  const referenceCode = `KLC-${suffix}`;
  const summaryLine = `${input.serviceType.trim()} in ${input.district.trim()} on ${input.preferredDate.trim()}`;
  return {referenceCode, summaryLine};
}

export function getNextSlideIndex(currentIndex: number, step: number, totalSlides: number): number {
  if (totalSlides <= 0) return 0;
  return (((currentIndex + step) % totalSlides) + totalSlides) % totalSlides;
}

export function getSlideTrackTransform(index: number, totalSlides: number): string {
  const safeIndex = getNextSlideIndex(index, 0, totalSlides);
  return `translate3d(-${safeIndex * 100}%, 0, 0)`;
}

export function formatWhatsAppPrefillText(input: EnquiryPayload, referenceCode: string): string {
  return [
    'Hello KarachiLux Concierge,',
    '',
    `Hospitality Enquiry (${referenceCode})`,
    `Name: ${input.fullName.trim()}`,
    `Email: ${input.email.trim()}`,
    `Phone: ${input.phone.trim()}`,
    `District: ${input.district.trim()}`,
    `Preferred Date: ${input.preferredDate.trim()}`,
    `Arrangement Type: ${input.serviceType.trim()}`,
    `Notes: ${input.notes.trim()}`,
  ].join('\n');
}

export function buildWhatsAppEnquiryUrl(
  input: EnquiryPayload,
  referenceCode: string,
  whatsappNumber = '923074277717'
): string {
  const text = formatWhatsAppPrefillText(input, referenceCode);
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function buildHotelWhatsAppUrl(
  hotelName: string,
  area: string,
  whatsappNumber = '923074277717'
): string {
  const text = [
    'Hello Escortskarachi,',
    '',
    `I would like to arrange VIP Escort / chauffeur concierge support at ${hotelName.trim()} (${area.trim()}).`,
    'Please share availability and coordination details.',
  ].join('\n');
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function getHotelPrefillFromParams(search: string): {
  district: string;
  notes: string;
} | null {
  const params = new URLSearchParams(search);
  const hotel = params.get('hotel')?.trim() || '';
  const district = params.get('district')?.trim() || '';
  if (!hotel && !district) return null;
  const notes = hotel
    ? `Concierge arrangement request for ${hotel}. Please confirm availability for chauffeur transfer, dining reservation, or guest liaison.`
    : '';
  return {district, notes};
}
