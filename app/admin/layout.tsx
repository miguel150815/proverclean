'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import ThemeToggle from '@/components/layout/ThemeToggle';
import type { User } from '@/lib/types';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    // Only check auth when leaving the login page (the layout of /admin persists
    // during navigation, so this runs once and not on each route change).
    if (pathname === '/admin/login') {
      return;
    }

    // Check auth
    (async () => {
      try {
        async function fetchMeOnce() {
          const res = await fetch('/api/auth?action=me', { cache: 'no-store' });
          const data = await res.json().catch(() => null);
          return { res, data };
        }

        // Retry mechanism to avoid race conditions with cookies
        let { data } = await fetchMeOnce();
        if (!data?.success || data.user?.role !== 'admin') {
          await new Promise((r) => setTimeout(r, 250));
          ({ data } = await fetchMeOnce());
        }

        if (!data?.success || data.user?.role !== 'admin') {
          router.replace('/admin/login');
          return;
        }
        setUser(data.user);
      } catch {
        router.replace('/admin/login');
      } finally {
        setAuthChecked(true);
      }
    })();

    // Get pending count — only once per session (already parallel with the auth check)
    fetch('/api/requests')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const pending = (d.requests as Array<{ status: string }>).filter((r) => r.status === 'pending').length;
          setPendingCount(pending);
        }
      })
      .catch(() => {/* silent */});
  }, [pathname?.startsWith('/admin/login') ? 'login' : 'app']); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogout() {
    await fetch('/api/auth?action=logout', { method: 'POST' });
    router.push('/');
  }

  const navItems = [
    { href: '/admin/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { href: '/admin/servicios', icon: 'cleaning_services', label: 'Servicios' },
    { href: '/admin/solicitudes', icon: 'assignment', label: 'Solicitudes', badge: pendingCount },
    { href: '/admin/finanzas', icon: 'receipt_long', label: 'Finanzas' },
    { href: '/admin/admins', icon: 'admin_panel_settings', label: 'Admins' },
    { href: '/admin/auditoria', icon: 'history', label: 'Auditoría' },
  ];

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (!authChecked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-page)' }}>
        <div style={{ color: 'var(--text-sub)' }}>Verificando sesión...</div>
      </div>
    );
  }

  if (!user) {
    // If auth check finished and we still have no user, we're redirecting.
    return null;
  }

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside id="sidebar" className={sidebarOpen ? 'open' : ''}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span style={{ position: 'relative', display: 'inline-block', width: 100, height: 36 }}>
              <Image src="/images/LOGO.png" alt="ProverClean" fill sizes="100px" style={{ objectFit: 'contain' }} />
            </span>
            <span className="sidebar-logo-text">Prover<span>Clean</span></span>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar" id="sidebarAvatar">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="sidebar-user-name" id="sidebarName">{user.name}</div>
            <div className="sidebar-user-role">Administrador</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Principal</div>
          {navItems.map((item) => (
            <button
              key={item.href}
              className={`sidebar-link ${pathname === item.href ? 'active' : ''}`}
              onClick={() => { router.push(item.href); setSidebarOpen(false); }}
            >
              <span className="icon material-icons">{item.icon}</span>
              {item.label}
              {item.badge ? <span className="badge">{item.badge}</span> : null}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="sidebar-link" id="btnLogout" onClick={handleLogout}>
            <span className="icon material-icons">logout</span> Cerrar Sesión
          </button>
          <button className="sidebar-link" style={{ marginTop: 4 }} onClick={() => router.push('/')}>
            <span className="icon material-icons">home</span> Ver Sitio
          </button>
        </div>
      </aside>

      {/* Main */}
      <main id="admin-main">
        <div className="admin-topbar">
          <h1 id="topbarTitle">
            {navItems.find((n) => n.href === pathname)?.label ?? 'Admin'}
          </h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <ThemeToggle />
            <button className="hamburger" style={{ display: 'flex' }} onClick={() => setSidebarOpen(!sidebarOpen)}>
              <span /><span /><span />
            </button>
          </div>
        </div>
        <div className="admin-body">{children}</div>
      </main>
    </div>
  );
}
