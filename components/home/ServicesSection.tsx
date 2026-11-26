'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { Service } from '@/lib/types';

const ICON_MAP: Record<string, string> = {
  sanitizer: 'sanitizer',
  people: 'groups',
  inventory: 'inventory_2',
  air: 'air',
  cleaning_services: 'cleaning_services',
};

interface ServicesSectionProps {
  onSolicitar: () => void;
}

export default function ServicesSection({ onSolicitar }: ServicesSectionProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/services')
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) {
          throw new Error((d && d.error) || 'Error al obtener servicios.');
        }
        return d;
      })
      .then((d) => {
        if (d?.success) setServices(d.services ?? []);
        else setError(d?.error || 'No se pudieron cargar los servicios.');
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'No se pudieron cargar los servicios.');
      })
      .finally(() => setLoading(false));
  }, []);

  // The global IntersectionObserver is attached on initial page mount.
  // Since service cards render after the fetch, ensure they become visible.
  useEffect(() => {
    if (loading) return;
    const section = document.getElementById('servicios');
    if (!section) return;
    const els = section.querySelectorAll('.reveal');
    els.forEach((el) => el.classList.add('visible'));
  }, [loading, services.length, error]);

  return (
    <section id="servicios" className="section">
      <div className="container">
        <div className="section-header reveal">
          <div className="section-label">Lo que hacemos</div>
          <h2>Nuestros <span className="gradient-text">Servicios</span></h2>
          <p>Soluciones integrales de limpieza y desinfección para empresas y hogares en Caracas.</p>
        </div>

        <div className="services-grid" id="servicesGrid">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="service-card-skeleton" style={{ animationDelay: `${i * 0.2}s` }} />
              ))
            : services.length === 0
              ? (
                <div className="reveal" style={{ gridColumn: '1 / -1', color: 'var(--text-sub)', textAlign: 'center', padding: '18px' }}>
                  {error ? error : 'Aún no hay servicios publicados.'}
                </div>
              )
              : services.map((svc) => (
                <div key={svc.id} className="service-card reveal">
                  {svc.image_url ? (
                    <div className="service-card-img-wrap">
                      <Image
                        src={svc.image_url}
                        alt={svc.name}
                        fill
                        sizes="(max-width: 960px) 100vw, 25vw"
                        style={{ objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="service-icon">
                      <span className="material-icons">{ICON_MAP[svc.icon ?? ''] ?? 'cleaning_services'}</span>
                    </div>
                  )}
                  <h3>{svc.name}</h3>
                  <p>{svc.short_desc ?? svc.description.slice(0, 120) + '...'}</p>
                  <span className="service-price">{svc.price_range}</span>
                  <div style={{ marginTop: 20 }}>
                    <button className="btn btn-outline btn-sm w-full" onClick={onSolicitar}>
                      Solicitar Servicio
                    </button>
                  </div>
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
