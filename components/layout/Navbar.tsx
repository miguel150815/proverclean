'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { User } from '@/lib/types';
import ThemeToggle from '@/components/layout/ThemeToggle';

interface NavbarProps {
  onOpenLogin: () => void;
}

export default function Navbar({ onOpenLogin }: NavbarProps) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [me, setMe] = useState<User | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth?action=me');
        const data = await res.json();
        if (!cancelled) setMe(data?.success ? (data.user ?? null) : null);
      } catch {
        if (!cancelled) setMe(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const links = [
    { href: '/#servicios', label: 'Servicios' },
    { href: '/#nosotros', label: 'Nosotros' },
    { href: '/#certificaciones', label: 'Certificaciones' },
    { href: '/#contacto', label: 'Contacto' },
    { href: '/politicas', label: 'Políticas' },
  ];

  return (
    <>
      <nav id="navbar" className={scrolled ? 'scrolled' : ''}>
        <div className="container">
          <div className="nav-inner">
            <a href="#hero" className="nav-logo">
              <span style={{ position: 'relative', display: 'inline-block', width: 110, height: 38 }}>
                <Image
                  src="/images/LOGO.png"
                  alt="ProverClean"
                  fill
                  sizes="110px"
                  style={{ objectFit: 'contain' }}
                />
              </span>
            </a>
            <ul className="nav-links">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="nav-link">{l.label}</Link>
                </li>
              ))}
            </ul>
            <div className="nav-actions">
              <ThemeToggle />
              {me ? (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    if (me.role === 'admin') router.push('/admin/dashboard');
                    else router.push('/client/panel');
                  }}
                >
                  <span className="material-icons" style={{ fontSize: '1rem' }}>dashboard</span>
                  Mi panel
                </button>
              ) : (
                <button className="btn btn-outline btn-sm" id="btnOpenLogin" onClick={onOpenLogin}>
                  <span className="material-icons" style={{ fontSize: '1rem' }}>person</span>
                  Iniciar Sesión
                </button>
              )}
            </div>
            <div className="hamburger" id="hamburger" onClick={() => setMobileOpen(true)}>
              <span /><span /><span />
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <div className={`mobile-menu ${mobileOpen ? 'open' : ''}`} id="mobileMenu">
        <button className="mobile-menu-close" onClick={() => setMobileOpen(false)}>
          <span className="material-icons">close</span>
        </button>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="mobile-link" onClick={() => setMobileOpen(false)}>
            {l.label}
          </Link>
        ))}
        {me ? (
          <button
            className="btn btn-green"
            style={{ marginTop: 16, width: '100%' }}
            onClick={() => {
              setMobileOpen(false);
              if (me.role === 'admin') router.push('/admin/dashboard');
              else router.push('/client/panel');
            }}
          >
            Mi panel
          </button>
        ) : (
          <button className="btn btn-green" style={{ marginTop: 16, width: '100%' }} onClick={() => { setMobileOpen(false); onOpenLogin(); }}>
            Iniciar Sesión
          </button>
        )}
      </div>
    </>
  );
}
