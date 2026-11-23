import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Políticas y Seguridad — ProverClean',
  description:
    'Políticas de seguridad general, tratamiento de datos personales y política de cookies de ProverClean.',
};

export default function PoliticasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
