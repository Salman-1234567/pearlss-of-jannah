import './globals.css';
import { readJSONSafe } from '@/lib/storage';
import ThemeScope from '@/components/ThemeScope';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import { CartProvider } from '@/components/CartContext';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const settings = await readJSONSafe('settings.json', {});
  return {
    title: settings?.seo?.metaTitle || 'PEARL PURSE | Premium Handbags',
    description: settings?.seo?.metaDescription || 'Premium handbags by Pearl Purse.',
    openGraph: {
      title: settings?.seo?.metaTitle || 'PEARL PURSE',
      description: settings?.seo?.metaDescription || 'Premium handbags by Pearl Purse.',
      images: settings?.seo?.ogImage ? [settings.seo.ogImage] : [],
    },
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Outfit:wght@300;400;500;600&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="/styles.css" />
        <link rel="stylesheet" href="/dark.css" />
      </head>
      <body>
        <ThemeScope />
        <CartProvider>
          {children}
          <FloatingWhatsApp />
        </CartProvider>
      </body>
    </html>
  );
}
