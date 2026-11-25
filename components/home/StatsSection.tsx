'use client';

import { useEffect } from 'react';

export default function StatsSection() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            const target = parseInt(el.getAttribute('data-target') ?? '0');
            let current = 0;
            const step = Math.max(1, Math.floor(target / 80));
            const timer = setInterval(() => {
              current = Math.min(current + step, target);
              el.textContent =
                target >= 1000
                  ? current.toLocaleString()
                  : current.toString();
              if (current >= target) clearInterval(timer);
            }, 20);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.5 }
    );

    document.querySelectorAll('.counter-stat').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const stats = [
    { icon: 'coronavirus', target: 1000000, suffix: '', label: 'Bacterias eliminadas por m²' },
    { icon: 'apartment', target: 70, suffix: '+', label: 'Empresas atendidas en Venezuela' },
    { icon: 'verified', target: 4, suffix: '', label: 'Certificaciones internacionales' },
    { icon: 'workspace_premium', target: 10, suffix: '+', label: 'Años de experiencia' },
  ];

  return (
    <section id="stats">
      <div className="container">
        <div className="stats-grid">
          {stats.map((s, i) => (
            <div key={i} className={`stat-item reveal reveal-delay-${i}`}>
              <div className="stat-icon"><span className="material-icons">{s.icon}</span></div>
              <div className="stat-number">
                <span className="counter-stat" data-target={s.target}>0</span>{s.suffix}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
