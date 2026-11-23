'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AuthModal from '@/components/auth/AuthModal';

type PolicyTab = 'seguridad' | 'cookies';

const LAST_UPDATED = '22 de noviembre de 2026';

export default function PoliticasPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<PolicyTab>('seguridad');

  useEffect(() => {
    function applyHash() {
      if (window.location.hash === '#cookies') setTab('cookies');
      else if (window.location.hash === '#seguridad') setTab('seguridad');
    }

    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  function changeTab(next: PolicyTab) {
    setTab(next);
    const hash = next === 'cookies' ? '#cookies' : '#seguridad';
    window.history.replaceState(null, '', `/politicas${hash}`);
  }

  return (
    <>
      <Navbar onOpenLogin={() => setAuthOpen(true)} />

      <main className="legal-page">
        <section className="legal-hero">
          <div className="container">
            <span className="section-label">Legal</span>
            <h1>Políticas y Seguridad</h1>
            <p>
              Transparencia sobre cómo protegemos tu información, cómo usamos los datos y qué
              cookies o almacenamiento local utiliza ProverClean.
            </p>

            <div className="legal-tabs" role="tablist" aria-label="Documentos legales">
              <button
                className={`legal-tab ${tab === 'seguridad' ? 'active' : ''}`}
                onClick={() => changeTab('seguridad')}
                role="tab"
                aria-selected={tab === 'seguridad'}
              >
                <span className="material-icons" style={{ fontSize: '1rem' }}>shield</span>
                Políticas y Seguridad General
              </button>
              <button
                className={`legal-tab ${tab === 'cookies' ? 'active' : ''}`}
                onClick={() => changeTab('cookies')}
                role="tab"
                aria-selected={tab === 'cookies'}
              >
                <span className="material-icons" style={{ fontSize: '1rem' }}>cookie</span>
                Política de Cookies
              </button>
            </div>
          </div>
        </section>

        <section className="section legal-section">
          <div className="container legal-layout">
            <aside className="legal-sidebar">
              <div className="legal-sidebar-card">
                <h4>En esta página</h4>
                <button
                  className={tab === 'seguridad' ? 'active' : ''}
                  onClick={() => changeTab('seguridad')}
                >
                  Políticas y Seguridad General
                </button>
                <button
                  className={tab === 'cookies' ? 'active' : ''}
                  onClick={() => changeTab('cookies')}
                >
                  Política de Cookies
                </button>
              </div>

              <div className="legal-sidebar-card legal-sidebar-contact">
                <h4>¿Necesitas ayuda?</h4>
                <p>Escríbenos para ejercer tus derechos o reportar un incidente de seguridad.</p>
                <a href="mailto:ventas@proverclean.com">ventas@proverclean.com</a>
                <a href="tel:+584244490854">0424-449-0854</a>
              </div>
            </aside>

            <article className="legal-content">
              {tab === 'seguridad' ? (
                <div id="seguridad">
                  <p className="legal-updated">Última actualización: {LAST_UPDATED}</p>

                  <p>
                    En ProverClean nos comprometemos a proteger la información de nuestros clientes,
                    visitantes y colaboradores. Esta política describe las medidas generales de
                    seguridad, el tratamiento de datos personales y las reglas de uso aceptable de
                    nuestro sitio web y paneles internos.
                  </p>

                  <h2>1. Alcance</h2>
                  <p>
                    Estas políticas aplican al sitio web de ProverClean, al formulario público de
                    solicitudes, al panel de clientes y al panel de administración. Al utilizar
                    cualquiera de estos canales aceptas las prácticas aquí descritas.
                  </p>

                  <h2>2. Seguridad de la información</h2>
                  <ul>
                    <li>
                      <strong>Acceso controlado por roles:</strong> clientes y administradores tienen
                      permisos distintos. Las funciones de gestión solo están disponibles para
                      cuentas administrativas autorizadas.
                    </li>
                    <li>
                      <strong>Contraseñas protegidas:</strong> las contraseñas se almacenan como
                      hashes PBKDF2 con sal aleatoria. Nunca guardamos contraseñas en texto plano ni
                      las mostramos en el panel.
                    </li>
                    <li>
                      <strong>Sesiones seguras:</strong> la sesión se mantiene mediante una cookie
                      <code>pc_session</code> con atributos <code>HttpOnly</code>, <code>SameSite=Lax</code> y
                      expiración de 7 días. En producción se transmite únicamente por HTTPS.
                    </li>
                    <li>
                      <strong>Auditoría administrativa:</strong> las acciones sensibles realizadas por
                      administradores (crear, actualizar o eliminar servicios, solicitudes, facturas,
                      tasas y cuentas) quedan registradas con fecha, responsable y detalle del cambio.
                    </li>
                    <li>
                      <strong>Comunicaciones cifradas:</strong> el sitio utiliza HTTPS en producción
                      para proteger los datos en tránsito.
                    </li>
                    <li>
                      <strong>Principio de mínimo privilegio:</strong> el acceso a la base de datos
                      desde el servidor utiliza credenciales de servicio que no se exponen al navegador.
                    </li>
                  </ul>

                  <h2>3. Datos personales que tratamos</h2>
                  <p>Podemos recopilar y tratar las siguientes categorías de datos:</p>
                  <ul>
                    <li>Datos de identificación y contacto: nombre, correo electrónico y teléfono.</li>
                    <li>Datos de servicio: dirección, municipio, fecha y hora preferida, descripción de la solicitud.</li>
                    <li>Datos de facturación: datos del cliente, conceptos, montos en USD y bolívares, tasa de cambio aplicada y estado de la factura.</li>
                    <li>Datos técnicos básicos: dirección IP y registros de actividad administrativa para fines de seguridad.</li>
                  </ul>

                  <h2>4. Finalidades del tratamiento</h2>
                  <ul>
                    <li>Atender solicitudes de servicio y coordinar la prestación.</li>
                    <li>Gestionar cuentas de clientes, facturación y soporte.</li>
                    <li>Mantener la seguridad del sitio, prevenir accesos no autorizados y auditar cambios.</li>
                    <li>Cumplir obligaciones legales, contables y fiscales aplicables.</li>
                  </ul>
                  <p>
                    No vendemos ni alquilamos datos personales. No utilizamos la información de
                    contacto para publicidad de terceros.
                  </p>

                  <h2>5. Confidencialidad y uso aceptable</h2>
                  <p>Al utilizar nuestros canales te comprometes a:</p>
                  <ul>
                    <li>No intentar acceder a cuentas, paneles o datos sin autorización.</li>
                    <li>No interferir con la seguridad, disponibilidad o integridad del sitio.</li>
                    <li>No extraer, automatizar o reutilizar datos de otros usuarios.</li>
                    <li>Mantener la confidencialidad de tus credenciales y notificar cualquier uso no autorizado.</li>
                  </ul>
                  <p>
                    El incumplimiento puede derivar en la suspensión del acceso y en las acciones
                    legales que correspondan.
                  </p>

                  <h2>6. Conservación de la información</h2>
                  <p>
                    Conservamos los datos durante el tiempo necesario para prestar el servicio,
                    mantener la relación comercial, cumplir obligaciones legales y atender
                    reclamaciones. Los registros de auditoría se conservan como evidencia de seguridad
                    y control interno.
                  </p>

                  <h2>7. Derechos de los usuarios</h2>
                  <p>
                    Puedes solicitar acceso, rectificación, actualización o eliminación de tus datos
                    personales, así como oponerte a determinados tratamientos. Para ejercer estos
                    derechos escríbenos a{' '}
                    <a href="mailto:ventas@proverclean.com">ventas@proverclean.com</a> indicando tu
                    nombre, correo registrado y la solicitud concreta. Podemos pedir una verificación
                    razonable de identidad antes de responder.
                  </p>

                  <h2>8. Incidentes de seguridad</h2>
                  <p>
                    Si detectas una vulnerabilidad, un acceso no autorizado o cualquier incidente
                    relacionado con la seguridad de la información, repórtalo de inmediato a{' '}
                    <a href="mailto:ventas@proverclean.com">ventas@proverclean.com</a>. Revisaremos el
                    caso, aplicaremos medidas de contención y, cuando corresponda, notificaremos a las
                    personas afectadas.
                  </p>

                  <h2>9. Cambios a esta política</h2>
                  <p>
                    Podemos actualizar esta política para reflejar cambios operativos, técnicos o
                    legales. Publicaremos la versión vigente en esta página con su fecha de
                    actualización.
                  </p>

                  <div className="legal-contact-card">
                    <strong>Contacto de privacidad y seguridad</strong>
                    <p>
                      Correo: <a href="mailto:ventas@proverclean.com">ventas@proverclean.com</a>
                      <br />
                      Teléfono: <a href="tel:+584244490854">0424-449-0854</a>
                      <br />
                      Ubicación: Carabobo y Distrito Capital, Venezuela.
                    </p>
                  </div>
                </div>
              ) : (
                <div id="cookies">
                  <p className="legal-updated">Última actualización: {LAST_UPDATED}</p>

                  <p>
                    Esta Política de Cookies explica qué cookies y tecnologías de almacenamiento
                    local utiliza ProverClean, para qué sirven y cómo puedes gestionarlas desde tu
                    navegador.
                  </p>

                  <h2>1. ¿Qué son las cookies?</h2>
                  <p>
                    Las cookies son pequeños archivos que un sitio web guarda en tu dispositivo.
                    También utilizamos almacenamiento local del navegador para recordar preferencias
                    de interfaz. Algunas cookies son esenciales para que el sitio funcione; otras son
                    opcionales.
                  </p>

                  <h2>2. Cookies y almacenamiento que utilizamos</h2>
                  <div className="legal-table-wrap">
                    <table className="legal-table">
                      <thead>
                        <tr>
                          <th>Nombre</th>
                          <th>Tipo</th>
                          <th>Finalidad</th>
                          <th>Duración</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td><code>pc_session</code></td>
                          <td>Esencial</td>
                          <td>Mantener la sesión iniciada de clientes y administradores.</td>
                          <td>7 días</td>
                        </tr>
                        <tr>
                          <td><code>pc-theme</code></td>
                          <td>Preferencia (almacenamiento local)</td>
                          <td>Recordar si prefieres el tema claro u oscuro del sitio.</td>
                          <td>Hasta borrar los datos del navegador</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p>
                    Actualmente no utilizamos cookies publicitarias, de perfilado ni píxeles de
                    seguimiento de redes sociales.
                  </p>

                  <h2>3. Tu consentimiento</h2>
                  <p>
                    Al ingresar al sitio mostramos un aviso de cookies. Puedes elegir
                    <strong> Aceptar todas</strong> o continuar <strong>solo con las esenciales</strong>.
                    El aviso se muestra nuevamente cada vez que recargas la página para que tengas
                    presente la información y puedas revisar esta política cuando quieras.
                  </p>
                  <p>
                    Las cookies esenciales son necesarias para el funcionamiento del sitio. Si las
                    bloqueas, funciones como iniciar sesión, acceder al panel o enviar solicitudes
                    pueden dejar de funcionar correctamente.
                  </p>

                  <h2>4. Cómo gestionar o eliminar cookies</h2>
                  <p>
                    Puedes configurar tu navegador para bloquear o eliminar cookies. Los pasos varían
                    según el navegador:
                  </p>
                  <ul>
                    <li><strong>Google Chrome:</strong> Configuración → Privacidad y seguridad → Cookies y otros datos de sitios.</li>
                    <li><strong>Microsoft Edge:</strong> Configuración → Cookies y permisos del sitio.</li>
                    <li><strong>Mozilla Firefox:</strong> Preferencias → Privacidad y seguridad → Cookies y datos del sitio.</li>
                    <li><strong>Safari:</strong> Preferencias → Privacidad → Gestionar datos de sitios web.</li>
                  </ul>
                  <p>
                    Ten en cuenta que borrar la cookie de sesión cerrará tu sesión y deberás iniciar
                    sesión nuevamente.
                  </p>

                  <h2>5. Servicios de terceros</h2>
                  <p>
                    El sitio carga tipografías e iconos desde Google Fonts. Estas solicitudes son
                    técnicas y no se utilizan para publicidad ni elaboración de perfiles. No
                    incorporamos cookies de redes sociales ni herramientas de analítica de terceros.
                  </p>

                  <h2>6. Cambios a esta política de cookies</h2>
                  <p>
                    Podemos actualizar esta política si incorporamos nuevas cookies o cambiamos su
                    finalidad. La versión vigente estará siempre disponible en esta página.
                  </p>

                  <div className="legal-contact-card">
                    <strong>¿Tienes dudas sobre cookies?</strong>
                    <p>
                      Escríbenos a <a href="mailto:ventas@proverclean.com">ventas@proverclean.com</a> y
                      con gusto te explicaremos cómo funciona el consentimiento en nuestro sitio.
                    </p>
                  </div>
                </div>
              )}
            </article>
          </div>
        </section>
      </main>

      <Footer />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
