export default function WhyUsSection() {
  const cards = [
    { icon: '⚡', title: 'Respuesta Rápida', desc: 'Contamos con disponibilidad inmediata en Valencia y Caracas. Coordinamos tu servicio en menos de 24 horas.' },
    { icon: '🛡️', title: 'Garantía Total', desc: 'Si no quedas satisfecho, regresamos sin costo adicional. Tu tranquilidad es nuestra prioridad.' },
    { icon: '🌱', title: 'Eco-Responsable', desc: 'Productos biodegradables y procesos que cuidan el medio ambiente sin sacrificar efectividad.' },
    { icon: '📊', title: 'Reportes Detallados', desc: 'Recibirás informe completo de cada servicio realizado con protocolos aplicados y áreas tratadas.' },
    { icon: '🔒', title: 'Personal de Confianza', desc: 'Todo nuestro equipo pasa por verificación de antecedentes y capacitación continua certificada.' },
    { icon: '📞', title: 'Soporte 24/7', desc: 'Estamos disponibles por WhatsApp para atender cualquier emergencia o consulta que tengas.' },
  ];

  return (
    <section id="why-us" className="section">
      <div className="container">
        <div className="section-header reveal">
          <div className="section-label" style={{ justifyContent: 'center', color: '#8DC43F' }}>¿Por qué nosotros?</div>
          <h2 style={{ color: 'var(--text-main)' }}>La diferencia <span style={{ color: '#6CB33F' }}>ProverClean</span></h2>
          <p style={{ color: 'rgba(180,195,255,0.55)' }}>
            No somos una empresa de limpieza común. Somos tu socio estratégico en higiene y desinfección profesional.
          </p>
        </div>
        <div className="why-grid">
          {cards.map((c, i) => (
            <div key={c.title} className={`why-card reveal${i > 0 ? ` reveal-delay-${i % 4}` : ''}`}>
              <div className="why-icon">{c.icon}</div>
              <div className="why-title">{c.title}</div>
              <div className="why-desc">{c.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
