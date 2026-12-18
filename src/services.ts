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

const questions = [
  {
    question: 'Che tipo di sito mi serve?',
    answer: 'Dipende da cosa deve succedere dopo la visita. Con un sito vetrina chi ti cerca capisce cosa fai e ti contatta. Con un portfolio mostri i tuoi lavori a chi potrebbe sceglierti. Con un e-commerce vendi direttamente online. Se sei indeciso, raccontami la tua attività e lo scegliamo insieme.',
    en: {
      question: 'What kind of website do I need?',
      answer: 'It depends on what should happen after the visit. With a business website, people looking for you understand what you do and get in touch. With a portfolio, you show your work to anyone who might choose you. With an online store, you sell directly. If you are unsure, tell me about your business and we will choose together.',
    },
  },
  {
    question: 'Cosa ti serve per cominciare?',
    answer: 'Mi serve sapere a chi ti rivolgi, cosa vorresti che facesse chi visita il sito e quali materiali hai già, per esempio logo, foto e testi. Basta un messaggio con queste informazioni, anche se non hai ancora tutto pronto.',
    en: {
      question: 'What do you need to get started?',
      answer: 'I need to know who you want to reach, what visitors should do on the site and what material you already have, such as a logo, photos and text. One message with this information is enough, even if not everything is ready yet.',
    },
  },
  {
    question: 'Quanto costa un sito?',
    answer: 'Il prezzo dipende da quante pagine servono e da cosa devono fare. Un sito vetrina richiede meno lavoro di un negozio con pagamenti e scorte da tenere aggiornate. Ti propongo una struttura e concordiamo il preventivo prima di iniziare.',
    en: {
      question: 'How much does a website cost?',
      answer: 'The price depends on how many pages you need and what they have to do. A business website takes less work than a store with payments and stock to keep up to date. I propose a structure and we agree on the quote before starting.',
    },
  },
  {
    question: 'Quanto tempo ci vuole?',
    answer: 'Concordiamo i tempi insieme al preventivo, in base alle pagine da realizzare e ai materiali già pronti. Se hai una data da rispettare, come un’apertura o un evento, scrivimela subito.',
    en: {
      question: 'How long does it take?',
      answer: 'We agree on the timing together with the quote, based on the pages to build and the material you already have. If you have a date to meet, such as an opening or an event, tell me right away.',
    },
  },
  {
    question: 'Posso vedere il sito prima che vada online?',
    answer: 'Sì. Rivediamo insieme una prima versione e decidiamo cosa cambiare. Poi la proviamo su telefono e computer, e solo dopo la mettiamo online.',
    en: {
      question: 'Can I see the site before it goes online?',
      answer: 'Yes. We review a first version together and decide what to change. Then we test it on phone and computer, and only after that we put it online.',
    },
  },
  {
    question: 'Un e-commerce può collegarsi al mio gestionale?',
    answer: 'Sì, se il tuo gestionale permette il collegamento, che serve a tenere le scorte del negozio online uguali a quelle del magazzino. Dimmi quale programma usi e lo verifico.',
    en: {
      question: 'Can an online store connect to my management software?',
      answer: 'Yes, if your software allows the connection, which keeps the stock in your online store the same as in your warehouse. Tell me which program you use and I will check.',
    },
  },
  {
    question: 'Posso avere animazioni o scene 3D come in questo sito?',
    answer: 'Sì. Le uso quando aiutano a ricordare il tuo lavoro, soprattutto nei portfolio. Chi vuole solo contattarti trova comunque una strada breve, senza dover guardare tutto.',
    en: {
      question: 'Can I have animation or 3D scenes like the ones on this site?',
      answer: 'Yes. I use them when they help people remember your work, especially in portfolios. Anyone who only wants to contact you still finds a short path, without having to watch everything.',
    },
  },
  {
    question: 'Il sito può essere in più lingue?',
    answer: 'Sì. Questo sito, per esempio, esiste in italiano e in inglese: si apre nella lingua del tuo dispositivo e puoi cambiarla con il tasto in alto.',
    en: {
      question: 'Can the site be in more than one language?',
      answer: 'Yes. This site, for example, exists in Italian and English: it opens in the language of your device and you can change it with the button at the top.',
    },
  },
  {
    question: 'Lavori solo con clienti di Milano?',
    answer: 'No. Lavoro da Milano per clienti in tutta Italia, in Europa e nel resto del mondo. Possiamo sentirci per email, al telefono o su WhatsApp.',
    en: {
      question: 'Do you only work with clients in Milan?',
      answer: 'No. I work from Milan for clients across Italy, Europe and the rest of the world. We can talk by email, by phone or on WhatsApp.',
    },
  },
]

export const faq = (lang: Lang) => questions.map(({ en, ...it }) => (lang === 'en' ? en : it))
