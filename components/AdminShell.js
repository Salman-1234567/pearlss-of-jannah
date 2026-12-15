'use client';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const links = [
  { href: '/admin', label: 'Dashboard', icon: '▦', exact: true },
  { href: '/admin/products', label: 'Products', icon: '▣' },
  { href: '/admin/categories', label: 'Categories', icon: '◫' },
  { href: '/admin/orders', label: 'Orders', icon: '▤' },
  { href: '/admin/customers', label: 'Customers', icon: '◉' },
  { href: '/admin/homepage', label: 'Homepage Manager', icon: '⌂' },
  { href: '/admin/banners', label: 'Banners', icon: '▧' },
  { href: '/admin/media', label: 'Media Library', icon: '▩' },
  { href: '/admin/settings', label: 'Website Settings', icon: '⚙' },
  { href: '/admin/seo', label: 'SEO Settings', icon: '◇' },
  { href: '/admin/whatsapp', label: 'WhatsApp Settings', icon: '◈' },
  { href: '/admin/password', label: 'Change Password', icon: '⌘' },
];

export default function AdminShell({ children, title, subtitle, email }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const current = links.find((link) => (
    link.exact ? pathname === link.href : pathname.startsWith(link.href)
  ));
  const heading = title || current?.label || 'Dashboard';

  useEffect(() => {
    try { setCollapsed(localStorage.getItem('pp_admin_collapsed') === '1'); } catch { /* ignore */ }
  }, []);

  function toggleSidebar() {
    setCollapsed((value) => {
      const next = !value;
      try { localStorage.setItem('pp_admin_collapsed', next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className={`admin-app${collapsed ? ' sidebar-collapsed' : ''}`}>
      {mobileOpen ? <div className="admin-mobile-overlay" onClick={() => setMobileOpen(false)} /> : null}
      <aside className={`admin-sidebar${mobileOpen ? ' mobile-open' : ''}`}>
        <Link href="/admin" className="admin-brand" onClick={() => setMobileOpen(false)}>
          <span>PEARL</span>
          <small>PURSE ADMIN</small>
        </Link>
        <div className="admin-sidebar-head">
          <button className="admin-sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar">
            {collapsed ? '»' : '«'}
          </button>
          <span className="admin-sidebar-label">Menu</span>
        </div>
        <nav className="admin-nav">
          {links.map((link) => {
            const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`admin-nav-link${active ? ' active' : ''}`}
                title={link.label}
                onClick={() => setMobileOpen(false)}
              >
                <span className="admin-nav-icon">{link.icon}</span>
                <span className="nav-label">{link.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer" className="admin-nav-link">
            <span className="admin-nav-icon">↗</span><span className="nav-label">View Website</span>
          </a>
          <button className="admin-nav-link logout-btn" onClick={logout}>
            <span className="admin-nav-icon">⇥</span><span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <button className="admin-mobile-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu">☰</button>
            <div>
              <h1>{heading}</h1>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          <div className="admin-user">{email || 'Admin'}</div>
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
