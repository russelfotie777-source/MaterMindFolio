import type { Metadata } from 'next';

import { ContactStudio } from '@/components/ContactStudio';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contacter MASTERMIND, Software Engineer basé à Douala : adresse directe et GitHub.',
  alternates: { canonical: '/contact' },
};

// Contact V1 (contrat, T19 ; DR-1, 03_ECRANS_ETATS, section 5) : canaux directs, aucun formulaire. Depuis le
// 27 novembre 2026, le même studio pétrole que la fin de l'accueil, choisi par Russel.
export default function Contact() {
  return <ContactStudio sur="page" />;
}
