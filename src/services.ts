import type { Lang } from './i18n'

const items = [
  {
    name: 'Sito vetrina',
    text: 'Chi ti trova dal telefono deve capire in pochi secondi cosa fai, dove lavori e come raggiungerti. Organizzo le pagine attorno ai tuoi servizi e porto il visitatore dalla prima domanda alla chiamata, al messaggio o alla richiesta di preventivo.',
    en: {
      name: 'Business website',
      text: 'People who find you on their phone need to understand in a few seconds what you do, where you work and how to reach you. I organize the pages around your services and take visitors from their first question to a call, a message or a quote request.',
    },
  },
  {
    name: 'Portfolio',
    text: 'Partiamo dai lavori che vuoi far ricordare. Per ciascuno scegliamo cosa mostrare del processo e del risultato. Posso usare immagini a tutto schermo, animazioni o scene 3D, con un percorso breve per chi vuole contattarti subito.',
    en: {
      name: 'Portfolio',
      text: 'We start from the work you want people to remember. For each piece we choose what to show of the process and the result. I can use full-screen images, animation or 3D scenes, with a short path for anyone who wants to contact you right away.',
    },
  },
  {
    name: 'E-commerce',
    text: 'Dal catalogo alla conferma dell’ordine, progetto il percorso di acquisto anche per chi usa una sola mano sul telefono. Sviluppo schede prodotto, carrello e pagamenti e, se serve, collego il negozio al gestionale che usi per le scorte.',
    en: {
      name: 'E-commerce',
      text: 'From the catalog to the order confirmation, I design the checkout for people using one hand on their phone too. I build product pages, cart and payments and, if needed, connect the store to the management software you use for stock.',
    },
  },
]

export const services = (lang: Lang) => items.map(({ en, ...it }) => (lang === 'en' ? en : it))
