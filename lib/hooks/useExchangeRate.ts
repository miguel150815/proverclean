'use client';

import { useEffect, useState, useCallback } from 'react';
import type { ExchangeRate } from '@/lib/types';

interface UseExchangeRateReturn {
  rate: ExchangeRate | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  /** Converts a USD amount to Bs using the active rate */
  toBs: (usd: number) => number;
  /** Formats Bs amount as a localized string (e.g. "Bs. 1.234,56") */
  formatBs: (bs: number) => string;
  /** Formats USD amount as a localized string (e.g. "$1,234.56") */
  formatUsd: (usd: number) => string;
}

/**
 * Hook reutilizable para obtener la tasa de cambio BCV activa.
 * Úsalo en cualquier componente de la aplicación:
 *
 * @example
 * const { rate, toBs, formatBs } = useExchangeRate();
 * const precioEnBs = toBs(precio_en_usd);
 */
export function useExchangeRate(): UseExchangeRateReturn {
  const [rate, setRate]     = useState<ExchangeRate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  const fetchRate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/exchange-rate', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setRate(data.rate);
      } else {
        setError(data.error ?? 'Error al obtener la tasa.');
      }
    } catch {
      setError('Error de conexión al obtener la tasa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchRate, 0);
    return () => clearTimeout(timer);
  }, [fetchRate]);

  const toBs = useCallback(
    (usd: number) => {
      if (!rate) return 0;
      return parseFloat((usd * rate.rate_usd_bs).toFixed(2));
    },
    [rate]
  );

  const formatBs = useCallback(
    (bs: number) =>
      `Bs. ${bs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    []
  );

  const formatUsd = useCallback(
    (usd: number) =>
      `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    []
  );

  return { rate, loading, error, refetch: fetchRate, toBs, formatBs, formatUsd };
}
