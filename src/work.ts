import type { Lang } from './i18n'

// Month and year mark the start of each project, not its duration. `en` holds only what changes in English.
const items = [
  {
    name: 'InvisionTech Group', date: 'Ott 2026', role: 'Technical Project Lead',
    text: 'Guido lo sviluppo di EGIS Net, EGIS Web e VisionEcosystem. Seguo anche la sicurezza e l’infrastruttura su cui girano i tre prodotti.',
    tags: 'Smart city / Infrastrutture', url: 'https://visionecosystem.eu',
    en: {
      date: 'Oct 2026', tags: 'Smart city / Infrastructure',
      text: 'I lead the development of EGIS Net, EGIS Web and VisionEcosystem. I also look after the security and the infrastructure the three products run on.',
    },
  },
  {
    name: 'Dental Comfortables', date: 'Lug 2026', role: 'Full-stack developer',
    text: 'Ho sviluppato un gestionale per studi dentistici che riunisce in un unico posto l’agenda, le cartelle cliniche e i preventivi.',
    tags: 'React · Kotlin · Keycloak · OpenBao',
    en: {
      date: 'Jul 2026',
      text: 'I built management software for dental practices that brings the calendar, patient records and quotes together in one place.',
    },
  },
  {
    name: 'Comfortables', date: 'Feb 2026', role: 'Full-stack developer',
    text: 'Un servizio per la ristorazione che collega sala e cucina. Le comande arrivano in tempo reale e ogni ristorante gestisce i propri tavoli.',
    tags: 'Vue 3 · Strapi · Supabase · Stripe', url: 'https://comfortables.eu',
    en: {
      text: 'A service for restaurants that connects the dining room and the kitchen. Orders arrive in real time and each restaurant manages its own tables.',
    },
  },
  {
    name: 'ComfortLogistics', date: 'Feb 2026', role: 'Full-stack developer',
    text: 'Ho realizzato il sistema di gestione del magazzino e delle scorte per la ristorazione, con un accesso condiviso con Comfortables.',
    tags: 'Node.js · Fastify · OpenID Connect',
    en: {
      text: 'I built the warehouse and stock management system for restaurants, with a login shared with Comfortables.',
    },
  },
  {
    name: 'Tecneva per ATM', date: 'Ago 2025', role: 'Software analyst developer',
    text: 'A Milano ho lavorato in consulenza per ATM, occupandomi di analisi e sviluppo software, basi di dati e integrazione dei flussi informativi.',
    tags: 'SQL Server · Oracle · SSIS · .NET',
    en: {
      name: 'Tecneva for ATM', date: 'Aug 2025',
      text: 'In Milan I worked as a consultant for ATM, the city’s public transport company, on software analysis and development, databases and the integration of data flows.',
    },
  },
  {
    name: 'Università di Ferrara e CNR ISOF', date: '2024–25', role: 'Tirocinio e tesi',
    text: 'Ho addestrato una rete neurale a giocare a Trionfo e Tressette. Ho costruito anche l’API e l’interfaccia per sfidarla.',
    tags: 'PyTorch · FastAPI · Monte Carlo Tree Search',
    en: {
      name: 'University of Ferrara and CNR ISOF', role: 'Internship and thesis',
      text: 'I trained a neural network to play Trionfo and Tressette, two Italian card games. I also built the API and the interface to challenge it.',
    },
  },
]

type Item = Omit<(typeof items)[number], 'en'> & { url?: string }

export const work = (lang: Lang): Item[] => items.map(({ en, ...it }) => (lang === 'en' ? { ...it, ...en } : it))
