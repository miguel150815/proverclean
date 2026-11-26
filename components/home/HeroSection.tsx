'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';

interface HeroSectionProps {
  onSolicitar: () => void;
}

export default function HeroSection({ onSolicitar }: HeroSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number }[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2.5 + 0.5,
        alpha: Math.random() * 0.5 + 0.1,
      });
    }

    function draw() {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const rgb = isDark ? '74,115,232' : '108,179,63';
      const lineAlpha = isDark ? 0.08 : 0.14;
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas!.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas!.height) p.vy *= -1;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(${rgb},${p.alpha})`;
        ctx!.fill();
      });
      // Connect nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dist = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
          if (dist < 120) {
            ctx!.beginPath();
            ctx!.strokeStyle = `rgba(${rgb},${lineAlpha * (1 - dist / 120)})`;
            ctx!.lineWidth = 0.8;
            ctx!.moveTo(particles[i].x, particles[i].y);
            ctx!.lineTo(particles[j].x, particles[j].y);
            ctx!.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    }
    draw();

    // Counter animation
    const counters = document.querySelectorAll<HTMLElement>('.counter');
    counters.forEach((c) => {
      const target = parseInt(c.getAttribute('data-target') ?? '0');
      let current = 0;
      const step = Math.max(1, Math.floor(target / 60));
      const timer = setInterval(() => {
        current = Math.min(current + step, target);
        c.textContent = current.toString();
        if (current >= target) clearInterval(timer);
      }, 30);
    });

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section id="hero">
      <canvas id="hero-canvas" ref={canvasRef} />
      <div className="hero-overlay" />
      <div className="container">
        <div className="hero-inner">
          {/* Left */}
          <div className="hero-content">
            <div className="hero-badge">
              <span className="dot" />
              Caracas y Valencia, Venezuela · Más de 10 años de experiencia
            </div>
            <h1 className="hero-title">
              Espacios <span>Impecables</span>,<br />Ambientes Seguros
            </h1>
            <p className="hero-desc">
              Hasta <strong style={{ color: 'var(--green)' }}>1.000.000 de bacterias</strong> se alojan en cada metro
              cuadrado de espacios que no se desinfectan. ProverClean transforma tu entorno con personal
              certificado y productos avalados por la OMS y EPA.
            </p>
            <div className="hero-actions">
              <a href="#servicios" className="btn btn-green btn-lg">
                <span className="material-icons" style={{ fontSize: '1.1rem' }}>cleaning_services</span>
                Ver Servicios
              </a>
              <button className="btn btn-outline btn-lg" id="btnSolicitarHero" onClick={onSolicitar}>
                <span className="material-icons" style={{ fontSize: '1.1rem' }}>calendar_month</span>
                Solicitar Servicio
              </button>
            </div>
            <div className="hero-stats">
              <div>
                <div className="hero-stat-num"><span className="counter" data-target="10">0</span>+</div>
                <div className="hero-stat-label">Años de experiencia</div>
              </div>
              <div>
                <div className="hero-stat-num"><span className="counter" data-target="500">0</span>+</div>
                <div className="hero-stat-label">Clientes satisfechos</div>
              </div>
              <div>
                <div className="hero-stat-num"><span className="counter" data-target="4">0</span></div>
                <div className="hero-stat-label">Certificaciones</div>
              </div>
            </div>
          </div>
          {/* Right */}
          <div className="hero-image-side">
            <div className="hero-floater">
              <div className="hero-floater-num">100%</div>
              <div className="hero-floater-label">Certificado</div>
            </div>
            <div className="hero-img-frame">
              <Image src="/images/impecable.jpg" alt="ProverClean equipo profesional en Carabobo, Distrito Capital" fill sizes="(max-width: 960px) 100vw, 45vw" style={{ objectFit: 'cover' }} priority />
              <div className="hero-img-badge">
                <div className="icon-wrap"><span className="material-icons">health_and_safety</span></div>
                <div>
                  <div className="hero-img-badge-title">Desinfección Garantizada</div>
                  <div className="hero-img-badge-text">Protocolos OMS · EPA · INSALUD</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
