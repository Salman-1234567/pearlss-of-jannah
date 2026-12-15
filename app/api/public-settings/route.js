import { json, error, getObject } from '@/lib/api-helpers';
import { getWhatsAppSettings } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const full = await getObject('settings.json');
    const wa = getWhatsAppSettings(full);
    return json({
      ok: true,
      settings: {
        siteName: full.siteName || 'PEARL PURSE',
        logoText: full.logoText || 'PEARL',
        logoSubtext: full.logoSubtext || 'PURSE',
        tagline: full.tagline || '',
        contactEmail: full.contactEmail || '',
        contactPhone: full.contactPhone || '',
        instagram: full.instagram || full.social?.instagram || '',
        whatsapp: full.whatsapp || full.social?.whatsapp || '',
        address: full.address || '',
        businessHours: full.businessHours || '',
        shipping: {
          freeAbove: Number(full.shipping?.freeAbove ?? 999),
          charge: Number(full.shipping?.charge ?? 99),
        },
        whatsappSettings: wa,
      },
    });
  } catch {
    return error('Failed to load public settings.', 500);
  }
}
