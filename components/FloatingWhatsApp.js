'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getEnquiryWhatsAppUrl, getWhatsAppSettings } from '@/lib/whatsapp';

export default function FloatingWhatsApp() {
  const pathname = usePathname() || '/';
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return undefined;
    let active = true;
    fetch('/api/public-settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (active && data.ok) setSettings(data.settings || {});
      })
      .catch(() => {});
    return () => { active = false; };
  }, [pathname]);

  if (pathname === '/admin' || pathname.startsWith('/admin/') || !settings) return null;

  const wa = getWhatsAppSettings(settings);
  if (!wa.floatingButton.enabled || !wa.valid) return null;

  const { url } = getEnquiryWhatsAppUrl(null, settings);
  if (!url) return null;

  const left = wa.floatingButton.position === 'bottom-left';

  return (
    <a
      className={`floating-wa${left ? ' left' : ''}`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${wa.floatingButton.label} on WhatsApp`}
      title={wa.floatingButton.label}
    >
      <span className="wa-tooltip" aria-hidden="true">Chat with us</span>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 0 0 4.76 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.13.82.84-3.05-.2-.31a8.25 8.25 0 0 1-1.27-4.42c0-4.56 3.71-8.27 8.27-8.27 2.21 0 4.29.86 5.85 2.42a8.23 8.23 0 0 1 2.42 5.85c0 4.56-3.71 8.27-8.28 8.27zm4.54-6.2c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.12-.17.25-.65.81-.8.98-.14.17-.29.19-.53.06-.25-.12-1.04-.38-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.56-1.36-.77-1.86-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.16 1.75 2.67 4.24 3.74.59.26 1.05.42 1.41.53.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z" />
      </svg>
      {wa.floatingButton.label ? <span className="floating-wa-label">{wa.floatingButton.label}</span> : null}
    </a>
  );
}
