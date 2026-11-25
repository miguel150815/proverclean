import type { Metadata } from 'next';
import './globals.css';
import ForceReauthOnReload from '@/components/auth/ForceReauthOnReload';
import CookieConsent from '@/components/legal/CookieConsent';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'ProverClean — Limpieza Profesional en Caracas',
  description:
    'ProverClean: empresa líder en limpieza y desinfección profesional en Carabobo y Caracas, Venezuela. Sanitizing Service, Cleaners certificados, Duct Sanitize e insumos de limpieza.',
  keywords: 'limpieza profesional Carabobo y Caracas, desinfección, sanitizing service, cleaners profesionales, Venezuela',
  openGraph: {
    title: 'ProverClean — Limpieza Profesional en Carabobo y Caracas',
    description: 'Hasta 1.000.000 de bacterias eliminadas por m² con productos certificados OMS y EPA.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/images/cropped-65.png" type="image/png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pc-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <Suspense fallback={null}>
          <ForceReauthOnReload />
        </Suspense>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
