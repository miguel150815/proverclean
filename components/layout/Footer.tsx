import Image from 'next/image';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer id="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="nav-logo">
              <span style={{ position: 'relative', display: 'inline-block', width: 120, height: 40 }}>
                <Image src="/images/LOGO.png" alt="ProverClean" fill sizes="120px" style={{ objectFit: 'contain' }} />
              </span>
            </div>
            <p>
              Empresa líder en limpieza y desinfección profesional en todo el estado Carabobo y Distrito Capital,
              Venezuela. Respaldada por certificaciones internacionales y más de
              una década de experiencia.
            </p>
            <div className="footer-socials">
              <a className="social-btn" href="https://wa.me/584144976027" target="_blank" rel="noreferrer" title="WhatsApp"><span className="material-icons">chat</span></a>
              <a className="social-btn" href="mailto:ventas@proverclean.com" title="Email"><span className="material-icons">mail</span></a>
              <a className="social-btn" href="tel:+584244490854" title="Teléfono"><span className="material-icons">call</span></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Servicios</h4>
            <ul>
              <li><Link href="/#servicios">→ Sanitizing Service</Link></li>
              <li><Link href="/#servicios">→ Cleaners Profesionales</Link></li>
              <li><Link href="/#servicios">→ Insumos ProverClean</Link></li>
              <li><Link href="/#servicios">→ Duct Sanitize</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Empresa</h4>
            <ul>
              <li><Link href="/#nosotros">→ Nosotros</Link></li>
              <li><Link href="/#certificaciones">→ Certificaciones</Link></li>
              <li><Link href="/#why-us">→ ¿Por qué elegirnos?</Link></li>
              <li><Link href="/#contacto">→ Contacto</Link></li>
              <li><Link href="/politicas">→ Políticas y Seguridad</Link></li>
              <li><Link href="/politicas#cookies">→ Política de Cookies</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Contacto</h4>
            <ul>
              <li><a href="tel:+584244490854" className="footer-contact-item"><span className="material-icons">call</span>0424-449-0854</a></li>
              <li><a href="tel:+582418687711" className="footer-contact-item"><span className="material-icons">call</span>0241-868-7711</a></li>
              <li><a href="mailto:ventas@proverclean.com" className="footer-contact-item"><span className="material-icons">mail</span>ventas@proverclean.com</a></li>
              <li><a href="#" className="footer-contact-item"><span className="material-icons">place</span>Carabobo, Distrito capital, Venezuela</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 ProverClean. Todos los derechos reservados.</span>
          <span>Diseñado para Carabobo, Distrito Capital, Venezuela</span>
        </div>
      </div>
    </footer>
  );
}
