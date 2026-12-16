import type { Lang } from './i18n'
import { STATIONS } from './world/direct.ts'

// Month and year mark the start of each project, not its duration. `en` holds only what changes in English.
const items = [
  {
    id: 'invision', name: 'InvisionTech Group', date: 'Ott 2026', role: 'Technical Project Lead',
    text: 'Guido lo sviluppo di EGIS Net, EGIS Web e VisionEcosystem. Seguo anche la sicurezza e l’infrastruttura su cui girano i tre prodotti.',
    tags: 'Smart city / Infrastrutture', url: 'https://visionecosystem.eu',
    en: {
      date: 'Oct 2026', tags: 'Smart city / Infrastructure',
      text: 'I lead the development of EGIS Net, EGIS Web and VisionEcosystem. I also look after the security and the infrastructure the three products run on.',
    },
  },
  {
    id: 'dental', name: 'Dental Comfortables', date: 'Lug 2026', role: 'Full-stack developer',
    text: 'Ho sviluppato un gestionale per studi dentistici che riunisce in un unico posto l’agenda, le cartelle cliniche e i preventivi.',
    tags: 'React · Kotlin · Keycloak · OpenBao',
    en: {
      date: 'Jul 2026',
      text: 'I built management software for dental practices that brings the calendar, patient records and quotes together in one place.',
    },
  },
  {
    id: 'comfortables', name: 'Comfortables', date: 'Feb 2026', role: 'Full-stack developer',
    text: 'Un servizio per la ristorazione che collega sala e cucina. Le comande arrivano in tempo reale e ogni ristorante gestisce i propri tavoli.',
    tags: 'Vue 3 · Strapi · Supabase · Stripe', url: 'https://comfortables.eu',
    en: {
      text: 'A service for restaurants that connects the dining room and the kitchen. Orders arrive in real time and each restaurant manages its own tables.',
    },
  },
  {
    id: 'logistics', name: 'ComfortLogistics', date: 'Feb 2026', role: 'Full-stack developer',
    text: 'Ho realizzato il sistema di gestione del magazzino e delle scorte per la ristorazione, con un accesso condiviso con Comfortables.',
    tags: 'Node.js · Fastify · OpenID Connect',
    en: {
      text: 'I built the warehouse and stock management system for restaurants, with a login shared with Comfortables.',
    },
  },
  {
    id: 'atm', name: 'Tecneva per ATM', date: 'Ago 2025', role: 'Analista sviluppatore',
    text: 'Sviluppo software per il trasporto pubblico di Milano. Integro i flussi di dati tra i sistemi di ATM con SQL Server, Oracle e .NET.',
    tags: 'SQL Server · Oracle · SSIS · .NET',
    en: {
      name: 'Tecneva for ATM', role: 'Software analyst developer', date: 'Aug 2025',
      text: 'I develop software for public transport in Milan. I integrate data across ATM’s systems using SQL Server, Oracle and .NET.',
    },
  },
  {
    id: 'trionfo', name: 'Università di Ferrara e CNR ISOF', date: '2024–25', role: 'Tirocinio e tesi',
    text: 'Ho addestrato una rete neurale a giocare a Trionfo e Tressette. Ho costruito anche l’API e l’interfaccia per sfidarla.',
    tags: 'PyTorch · FastAPI · Monte Carlo Tree Search',
    en: {
      name: 'University of Ferrara and CNR ISOF', role: 'Internship and thesis',
      text: 'I trained a neural network to play Trionfo and Tressette, two Italian card games. I also built the API and the interface to challenge it.',
    },
  },
] as const

type Item = {
  id: (typeof items)[number]['id']
  name: string
  role: string
  date: string
  text: string
  tags: string
  url?: string
}

export const work = (lang: Lang): Item[] => items.map(({ en, ...it }) => (lang === 'en' ? { ...it, ...en } : it))

// Each archive id points to a cover in public/covers. Reuse job names,
// links and dates, with shorter copy and optional titles for the small cards.
type CardText = [category: string, text: string, title?: string]
type Card =
  | { id: Exclude<Item['id'], keyof typeof STATIONS>; it: CardText; en: CardText }
  | { id: 'games' | 'diploma'; date: string; it: Required<CardText>; en: Required<CardText> }
const cards: Card[] = [
  { id: 'comfortables',
    it: ['Ristorazione', 'Le comande passano dalla sala alla cucina in tempo reale.'],
    en: ['Restaurants', 'Orders go straight from the dining room to the kitchen in real time.'] },
  { id: 'logistics',
    it: ['Logistica', 'Magazzino e scorte per la ristorazione, con lo stesso accesso di Comfortables.'],
    en: ['Logistics', 'Restaurant stock and warehouse management with a shared Comfortables login.'] },
  { id: 'dental',
    it: ['Odontoiatria', 'Agenda, cartelle cliniche e preventivi in un’unica app per lo studio.'],
    en: ['Dentistry', 'Appointments, patient records and quotes in one app for dental practices.'] },
  { id: 'games', date: '2025',
    it: ['Statale di Milano', 'Magistrale in Informatica in corso. Studio come si progettano e sviluppano i videogiochi.', 'Videogiochi'],
    en: ['University of Milan', 'I’m pursuing an MSc in Computer Science, specialising in game design and development.', 'Video games'] },
  { id: 'trionfo',
    it: ['Ferrara / CNR ISOF', 'Per la tesi in Informatica ho insegnato a una rete neurale a giocare a Trionfo e Tressette.', 'Un’IA al tavolo'],
    en: ['Ferrara / CNR ISOF', 'For my computer science thesis I trained a neural network to play Trionfo and Tressette.', 'AI at the table'] },
  { id: 'diploma', date: '2021',
    it: ['Diploma tecnico', 'Ho studiato informatica e telecomunicazioni, dalle reti alla programmazione.', 'Reti e sistemi'],
    en: ['Technical diploma', 'I studied computer science and telecommunications, from networking to programming.', 'Networks & systems'] },
]

export function portfolio(lang: Lang) {
  const jobs = work(lang)
  const featured = Object.keys(STATIONS) as (keyof typeof STATIONS)[]
  const main = featured.map(id => ({ ...jobs.find(job => job.id === id)!, id }))
  const archive = cards.map(card => {
    const [category, text, title] = card[lang]
    if ('date' in card) return { id: card.id, title: card[lang][2], category, text, date: card.date, url: undefined }
    const job = jobs.find(job => job.id === card.id)!
    const date = job.date.split(' ').at(-1)!
    return { id: card.id, title: title ?? job.name, category, text, date, url: job.url }
  })
  return { main, archive }
}
