/**
 * WhatsApp Click-to-Chat Service
 * Generates bilingual-friendly shop pickup notifications.
 * IMPORTANT: DarziPlan has NO HOME DELIVERY — customers collect orders at the shop.
 */

function sanitizePhoneForWhatsApp(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Default to India (+91) if a 10-digit local number is provided
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildReadyWhatsAppNotification({ order, customer, settings }) {
  const shopName = settings?.shopName || 'DarziPlan Tailoring Studio';
  const shopAddress = settings?.shopAddress || 'our tailoring shop';
  const balance = Math.max(0, Number(order.remainingBalance || 0));

  const englishLines = [
    `Hello ${customer?.name || 'Valued Customer'},`,
    `Your tailoring order *${order.orderNumber}* (${order.quantity}x ${order.dressType}) is now *READY* at ${shopName}!`,
    balance > 0
      ? `Remaining balance to pay at pickup: Rs. ${balance.toFixed(2)}`
      : `Payment status: Fully Paid`,
    `Please visit our shop (${shopAddress}) to collect your clothes. (Shop pickup only — no home delivery).`,
    `Thank you!`,
  ];

  const tamilLines = [
    `வணக்கம் ${customer?.name || 'வாடிக்கையாளர்'},`,
    `${shopName}-ல் உங்கள் ஆர்டர் *${order.orderNumber}* (${order.quantity}x ${order.dressType}) இப்போது *தயாராக* உள்ளது!`,
    balance > 0
      ? `மீதித் தொகை: ரூ. ${balance.toFixed(2)}`
      : `கட்டண நிலை: முழுமையாக செலுத்தப்பட்டது`,
    `தயவுசெய்து எங்கள் கடைக்கு (${shopAddress}) நேரில் வந்து உங்கள் உடைகளைப் பெற்றுக்கொள்ளவும்.`,
  ];

  const message = `${englishLines.join('\n')}\n\n---\n${tamilLines.join('\n')}`;
  const cleanPhone = sanitizePhoneForWhatsApp(customer?.phone);
  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedMessage}`
    : `https://wa.me/?text=${encodedMessage}`;

  return {
    phone: cleanPhone,
    message,
    whatsappUrl,
  };
}
