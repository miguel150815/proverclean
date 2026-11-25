import Image from 'next/image';

export default function AboutSection() {
  const features = [
    {
      icon: 'track_changes',
      title: 'Planificación y Orden',
      text: 'Cada servicio es planificado meticulosamente para garantizar resultados consistentes y sin interrupciones a tu operación.',
    },
    {
      icon: 'groups',
      title: 'Personal Certificado',
      text: 'No es un empleado, es un servicio completo. Seleccionamos, capacitamos y supervisamos a cada miembro del equipo.',
    },
    {
      icon: 'science',
      title: 'Productos Certificados',
      text: 'Utilizamos exclusivamente insumos avalados por OMS y EPA que garantizan una desinfección efectiva y segura.',
    },
  ];

  return (
    <section id="nosotros" className="section">
      <div className="container">
        <div className="about-grid">
          <div className="about-img-wrap reveal">
            <div className="about-img-frame">
              <Image
                src="/images/equipo.jpg"
                alt="Equipo y servicio ProverClean en Valencia y Caracas"
                fill
                sizes="(max-width: 960px) 100vw, 50vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="about-cert-badge">
              {[
                ['OMS', 'Organización Mundial de la Salud'],
                ['EPA', 'Environmental Protection Agency'],
                ['INSALUD', 'Venezuela'],
                ['UC', 'Universidad de Carabobo'],
              ].map(([name, full]) => (
                <div key={name} className="about-cert-row">
                  <span className="about-cert-dot" />
                  <strong>{name}</strong> {full}
                </div>
              ))}
            </div>
          </div>

          <div className="about-content reveal reveal-delay-1">
            <div className="section-label">Nuestro propósito</div>
            <h2>Más de una década <span className="gradient-text">brindando espacios limpios</span></h2>
            <p style={{ color: 'var(--text-sub)', margin: '16px 0', lineHeight: 1.7 }}>
              ProverClean nació con una misión clara: transformar la percepción tradicional de la limpieza en
              Venezuela, ofreciendo un servicio de clase mundial respaldado por ciencia, certificaciones
              internacionales y un equipo dedicado.
            </p>
            <p style={{ color: 'var(--text-sub)', lineHeight: 1.7 }}>
              Ahora en <strong>Caracas</strong>, llevamos nuestra trayectoria y experiencia para mantener tus
              espacios corporativos y residenciales en óptimas condiciones de higiene.
            </p>
            <div className="about-features">
              {features.map((f) => (
                <div key={f.title} className="about-feature">
                  <div className="about-feature-icon"><span className="material-icons">{f.icon}</span></div>
                  <div>
                    <div className="about-feature-title">{f.title}</div>
                    <div className="about-feature-text">{f.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <a href="#contacto" className="btn btn-primary">
              <span className="material-icons" style={{ fontSize: '1rem' }}>phone</span>
              Contáctanos
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
