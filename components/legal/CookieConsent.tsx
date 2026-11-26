'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

export default function CookieConsent() {
  const pathname = usePathname();
  // El aviso se muestra en cada carga/reinicio de la página. No se guarda
  // una aceptación permanente, tal como se solicitó.
  const [visible, setVisible] = useState(true);

  // El aviso es para el sitio público; los paneles internos no lo necesitan.
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/client')) {
    return null;
  }

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Aviso de cookies">
      <div className="cookie-banner-icon" aria-hidden="true"><span className="material-icons">cookie</span></div>
      <div className="cookie-banner-content">
        <strong>Tu privacidad importa</strong>
        <p>
          Usamos cookies esenciales para que el sitio funcione y para mantener tu sesión.
          Puedes aceptar todas o continuar solo con las esenciales. Más información en nuestra{' '}
          <a href="/politicas#cookies">Política de Cookies</a>.
        </p>
      </div>
      <div className="cookie-banner-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => setVisible(false)}>
          Solo esenciales
        </button>
        <button className="btn btn-green btn-sm" onClick={() => setVisible(false)}>
          Aceptar todas
        </button>
      </div>
    </div>
  );
}
