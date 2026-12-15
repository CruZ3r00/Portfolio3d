import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import App from './App'
import Info from './Info'
import { EMAIL, GITHUB, LINKEDIN } from './Navigation'
import { services } from './services'

const home = 'https://filippo-manzini.comfortables.eu/'
const image = home + 'og.jpg'
const alt = 'Filippo Manzini e il suo avatar 3D davanti alla scrivania'
const pages = {
  '': {
    type: 'ProfilePage',
    title: 'Filippo Manzini · Sviluppo siti web ed e-commerce a Milano',
    description: 'Sviluppatore full-stack a Milano. Realizzo siti vetrina, portfolio ed e-commerce. Scopri i servizi, i progetti software e la mia storia in un film 3D.',
  },
  servizi: {
    type: 'WebPage',
    title: 'Siti web a Milano, siti vetrina ed e-commerce | Filippo Manzini',
    description: 'Cerchi un sito vetrina, un portfolio o un e-commerce? Scopri come progetto e sviluppo il tuo sito da Milano, per clienti in Italia, in Europa e nel mondo.',
  },
  lavori: {
    type: 'CollectionPage',
    title: 'Progetti software ed esperienze | Filippo Manzini',
    description: 'I miei lavori come sviluppatore full-stack e Technical Project Lead, dai gestionali per ristoranti e studi dentistici ai trasporti pubblici e alla ricerca.',
  },
  contatti: {
    type: 'ContactPage',
    title: 'Contatti a Milano e San Benedetto Po | Filippo Manzini',
    description: 'Parliamo del tuo sito o progetto software. Contattami via email, telefono, WhatsApp o LinkedIn. Trovi qui anche il mio GitHub e gli indirizzi.',
  },
}

const person = {
  '@type': 'Person', '@id': home + '#person', name: 'Filippo Manzini', url: home, image,
  jobTitle: 'Sviluppatore full-stack e Technical Project Lead',
  email: EMAIL, sameAs: [LINKEDIN, GITHUB],
  address: { '@type': 'PostalAddress', addressLocality: 'Milano', addressCountry: 'IT' },
  worksFor: { '@type': 'Organization', name: 'InvisionTech Group', url: 'https://visionecosystem.eu' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Università degli Studi di Ferrara' },
  knowsAbout: ['Sviluppo full-stack', 'Siti portfolio', 'Siti vetrina', 'E-commerce', 'SaaS', 'Vue.js', 'React', 'Node.js', 'Kotlin', '.NET', 'SQL Server', 'Oracle', 'Supabase', 'Stripe'],
}
const author = { '@id': person['@id'] }
const site = {
  '@type': 'WebSite', '@id': home + '#website', name: person.name, url: home, inLanguage: 'it-IT', author,
}

export function render(page: keyof typeof pages) {
  const { type, title, description } = pages[page]
  const url = page ? home + page + '/' : home
  const serviceList = services.map(({ name, text }) => ({
    '@type': 'Service', name, description: text, provider: author,
    areaServed: ['Italia', 'Europa', 'Worldwide'],
  }))
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [person, site, {
      '@type': type, '@id': url + '#page', url, name: title, description, inLanguage: 'it-IT',
      isPartOf: { '@id': site['@id'] }, author,
      mainEntity: page === 'servizi' ? serviceList : page === 'lavori' ? undefined : author,
    }],
  }
  const head = renderToStaticMarkup(<>
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta name="author" content={person.name} />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href={url} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={person.name} />
    <meta property="og:locale" content="it_IT" />
    <meta property="og:url" content={url} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={image} />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={alt} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={alt} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
  </>)
  const app = renderToString(page ? <Info page={page} /> : <App />)
  return { head, app }
}
