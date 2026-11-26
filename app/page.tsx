'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import HeroSection from '@/components/home/HeroSection';
import StatsSection from '@/components/home/StatsSection';
import ServicesSection from '@/components/home/ServicesSection';
import AboutSection from '@/components/home/AboutSection';
import GallerySection from '@/components/home/GallerySection';
import CertificationsSection from '@/components/home/CertificationsSection';
import WhyUsSection from '@/components/home/WhyUsSection';
import ContactSection from '@/components/home/ContactSection';
import AuthModal from '@/components/auth/AuthModal';

export default function Home() {
  const [authOpen, setAuthOpen] = useState(false);

  // Reveal on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

    // Scroll progress bar
    function updateProgress() {
      const bar = document.getElementById('scroll-progress');
      if (!bar) return;
      const scrolled = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = `${(scrolled / total) * 100}%`;
    }
    window.addEventListener('scroll', updateProgress);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateProgress);
    };
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('auth') === '1') {
      setTimeout(() => setAuthOpen(true), 0);
    }
  }, []);

  return (
    <>
      {/* Scroll progress */}
      <div id="scroll-progress" />

      {/* WhatsApp float */}
      <a id="whatsapp-float" href="https://wa.me/584144976027" target="_blank" rel="noreferrer" title="Escríbenos por WhatsApp">
        <span className="material-icons" style={{ fontSize: '1.7rem' }}>chat</span>
      </a>

      <Navbar onOpenLogin={() => setAuthOpen(true)} />

      <main>
        <HeroSection onSolicitar={() => setAuthOpen(true)} />
        <StatsSection />
        <ServicesSection onSolicitar={() => setAuthOpen(true)} />
        <AboutSection />
        <GallerySection />
        <CertificationsSection />
        <WhyUsSection />
        <ContactSection />
      </main>

      <Footer />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
