'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

function isReloadNavigation(): boolean {
  try {
    const navEntries = performance.getEntriesByType?.('navigation') as PerformanceNavigationTiming[] | undefined;
    const entry = navEntries?.[0];
    if (entry?.type) return entry.type === 'reload';

    // Fallback (deprecated but still available in some browsers)
    // 1 == TYPE_RELOAD
    // eslint-disable-next-line deprecation/deprecation
    const legacy = (performance as unknown as { navigation?: { type?: number } }).navigation?.type;
    return legacy === 1;
  } catch {
    return false;
  }
}

export default function ForceReauthOnReload() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Si estamos en el panel de administración, NO queremos forzar reauth al recargar.
    if (pathname.startsWith('/admin') || pathname.startsWith('/client')) {
      return;
    }

    if (!isReloadNavigation()) return;

    const alreadyForced = searchParams.get('auth') === '1';
    if (alreadyForced) return;

    (async () => {
      // Solo cerramos sesión y mandamos al home si NO estamos en una ruta protegida
      // que maneja su propia lógica de sesión.
      await fetch('/api/auth?action=logout', { method: 'POST' }).catch(() => null);

      const target = '/?auth=1';
      router.replace(target);
      router.refresh();
    })();
  }, [pathname, searchParams, router]);

  return null;
}

