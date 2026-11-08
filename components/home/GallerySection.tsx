import Image from 'next/image';

const images = [1, 2, 3, 4, 5, 6];

export default function GallerySection() {
  // Duplicate for infinite scroll
  const all = [...images, ...images];

  return (
    <section id="galeria" className="section gallery-section">
      <div className="gallery-header reveal">
        <div className="section-label" style={{ justifyContent: 'center' }}>Nuestros Resultados</div>
        <h2>Galería de <span className="gradient-text">Trabajos Impecables</span></h2>
        <p>Un vistazo a nuestros servicios en oficinas, hogares y espacios comerciales en Valencia y Caracas.</p>
      </div>

      <div className="gallery-slider">
        <div className="gallery-track">
          {all.map((n, i) => (
            <div key={i} className="gallery-item">
              <Image
                src={`/images/${n}.jpg`}
                alt={`Limpieza profesional ${n}`}
                width={280}
                height={200}
                style={{ width: 280, height: 200, objectFit: 'cover' }}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
