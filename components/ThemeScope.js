'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ThemeScope() {
  const pathname = usePathname() || '/';

  useEffect(() => {
    const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
    document.documentElement.classList.toggle('public-theme', !isAdmin);
    document.documentElement.classList.toggle('admin-theme', isAdmin);
    return () => {
      document.documentElement.classList.remove('public-theme', 'admin-theme');
    };
  }, [pathname]);

  return null;
}
