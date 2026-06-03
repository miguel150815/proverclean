export default function CertificationsSection() {
  const certs = [
    { badge: '🌍', name: 'OMS', full: 'Organización Mundial de la Salud' },
    { badge: '🌿', name: 'EPA', full: 'Environmental Protection Agency' },
    { badge: '🏥', name: 'INSALUD', full: 'Instituto Nacional de Salud' },
    { badge: '🎓', name: 'UC', full: 'Universidad de Carabobo' },
  ];

  return (
    <section id="certificaciones" className="section" style={{ background: 'var(--bg-section)', padding: '80px 0' }}>
      <div className="container">
        <div className="section-header reveal">
          <div className="section-label">Avales</div>
          <h2>Nuestras <span className="gradient-text">Certificaciones</span></h2>
          <p>Respaldados por las organizaciones más reconocidas en salud, ambiente y educación.</p>
        </div>
        <div className="certs-grid">
          {certs.map((c, i) => (
            <div key={c.name} className={`cert-card reveal${i > 0 ? ` reveal-delay-${i}` : ''}`}>
              <div className="cert-badge">{c.badge}</div>
              <div className="cert-name">{c.name}</div>
              <div className="cert-full">{c.full}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
