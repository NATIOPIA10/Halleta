import type {ContactMethod} from '../types';

export function channelLabel(type: string): string {
  switch (type.toLowerCase()) {
    case 'whatsapp':
      return 'WhatsApp';
    case 'phone':
      return 'Phone';
    case 'email':
      return 'Email';
    case 'telegram':
      return 'Telegram';
    case 'instagram':
      return 'Instagram';
    case 'facebook':
      return 'Facebook';
    case 'sms':
      return 'SMS';
    default:
      return type.charAt(0).toUpperCase() + type.slice(1);
  }
}

export function supportsPrefill(type: string): boolean {
  const t = type.toLowerCase();
  return t === 'whatsapp' || t === 'email';
}

function cleanPhoneDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function buildChannelUrl(
  method: ContactMethod,
  message: string,
  subject = 'Workshop Inquiry'
): string {
  const type = method.type.toLowerCase();
  const value = method.value.trim();

  if (type === 'whatsapp') {
    const digits = cleanPhoneDigits(value);
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  if (type === 'email') {
    return `mailto:${value}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }
  if (type === 'phone') {
    return `tel:${value.replace(/\s+/g, '')}`;
  }
  if (type === 'sms') {
    return `sms:${value.replace(/\s+/g, '')}`;
  }
  if (type === 'telegram') {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }
    return `https://t.me/${value.replace(/^@/, '')}`;
  }
  if (type === 'instagram') {
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    return `https://instagram.com/${value.replace(/^@/, '')}`;
  }
  if (type === 'facebook') {
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    return `https://facebook.com/${value.replace(/^@/, '')}`;
  }
  return value;
}

export function buildProductInquiryMessage(productName: string, siteName: string): string {
  return `Hello ${siteName}, I would like to ask about "${productName}". Could you share more details on custom sizing, available wood slabs, and lead time?`;
}

export function buildCustomOrderMessage(input: {
  siteName: string;
  customer_name: string;
  product_type: string;
  wood_type?: string;
  epoxy_color?: string;
  dimensions: string;
  message: string;
}): string {
  const lines = [
    `Hello ${input.siteName}, I just submitted a custom order inquiry:`,
    `Name: ${input.customer_name}`,
    `Piece: ${input.product_type}`,
    input.wood_type ? `Wood: ${input.wood_type}` : '',
    input.epoxy_color ? `Epoxy Color: ${input.epoxy_color}` : '',
    `Dimensions: ${input.dimensions}`,
    `Details: ${input.message}`,
  ].filter(Boolean);
  return lines.join('\n');
}
