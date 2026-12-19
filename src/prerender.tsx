import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import App from './App'
import { introScript } from './FilmLoader'
import Info, { Missing } from './Info'
import { PATHS, other, pickScript, type Lang, type Page } from './i18n'
import { EMAIL, GITHUB, LINKEDIN } from './Navigation'
import { services } from './services'
import { work } from './work'

const origin = 'https://filippo-manzini.comfortables.eu'
const home = origin + '/'
const image = home + 'og.jpg'
const abs = (lang: Lang, page: Page) => origin + PATHS[lang][page]

const types = { '': 'ProfilePage', servizi: 'WebPage', lavori: 'CollectionPage', contatti: 'ContactPage' }

const copy = {
  it: {
    locale: 'it_IT', inLanguage: 'it-IT',
    alt: 'Filippo Manzini e il suo avatar 3D davanti alla scrivania',
    jobTitle: 'Sviluppatore full-stack e Technical Project Lead',
    knowsAbout: ['Sviluppo full-stack', 'Siti portfolio', 'Siti vetrina', 'E-commerce'],
    areaServed: ['Italia', 'Europa', 'Worldwide'],
    pages: {
      '': {
        title: 'Filippo Manzini · Sviluppatore full-stack a Milano',
        description: 'Il mio lavoro per ATM con Tecneva e come Technical Project Lead in InvisionTech. Una storia in 3D tra trasporto pubblico, città connesse e software.',
      },
      servizi: {
        title: 'Realizzazione siti web a Milano | Filippo Manzini',
        description: 'Cerchi un sito vetrina, un portfolio o un e-commerce? Scopri come progetto e sviluppo il tuo sito da Milano, per clienti in Italia, in Europa e nel mondo.',
      },
      lavori: {
        title: 'Progetti software ed esperienze | Filippo Manzini',
        description: 'I miei lavori come sviluppatore full-stack e Technical Project Lead, dai gestionali per ristoranti e studi dentistici ai trasporti pubblici e alla ricerca.',
      },
      contatti: {
        title: 'Contatti a Milano e San Benedetto Po | Filippo Manzini',
        description: 'Parliamo del tuo sito o progetto software. Contattami via email, telefono, WhatsApp o LinkedIn. Trovi qui anche il mio GitHub e gli indirizzi.',
      },
    },
  },
  en: {
    locale: 'en_US', inLanguage: 'en',
    alt: 'Filippo Manzini and his 3D avatar at the desk',
    jobTitle: 'Full-stack developer and Technical Project Lead',
    knowsAbout: ['Full-stack development', 'Portfolio websites', 'Business websites', 'E-commerce'],
    areaServed: ['Italy', 'Europe', 'Worldwide'],
    pages: {
      '': {
        title: 'Filippo Manzini · Full-stack developer in Milan',
        description: 'My work for ATM through Tecneva and as Technical Project Lead at InvisionTech. A 3D story about public transport, connected cities and software.',
      },
      servizi: {
        title: 'Web design and development in Milan | Filippo Manzini',
        description: 'Need a business website, a portfolio or an online store? See how I design and build your site from Milan, for clients in Italy, Europe and worldwide.',
      },
      lavori: {
        title: 'Software projects and experience | Filippo Manzini',
        description: 'My work as a full-stack developer and Technical Project Lead, from software for restaurants and dental practices to public transport and research.',
      },
      contatti: {
        title: 'Contact in Milan and San Benedetto Po | Filippo Manzini',
        description: 'Let’s talk about your website or software project. Reach me by email, phone, WhatsApp or LinkedIn. You will also find my GitHub and addresses here.',
      },
    },
  },
} satisfies Record<Lang, unknown>

export function render(page: Page | '404', lang: Lang) {
  const intro = <script dangerouslySetInnerHTML={{ __html: introScript }} />
  // out of search results, and no language redirect: it answers at any address
  if (page === '404') return {
    head: '<title>Pagina non trovata · Page not found | Filippo Manzini</title><meta name="robots" content="noindex">' + renderToStaticMarkup(intro),
    app: renderToString(<Missing />),
  }
  const c = copy[lang]
  const { title, description } = c.pages[page]
  const url = abs(lang, page)
  const person = {
    '@type': 'Person', '@id': home + '#person', name: 'Filippo Manzini', url: home, image,
    jobTitle: c.jobTitle,
    email: EMAIL, telephone: '+39 345 790 3167', sameAs: [LINKEDIN, GITHUB],
    address: { '@type': 'PostalAddress', addressLocality: 'Milano', addressCountry: 'IT' },
    worksFor: [
      { '@type': 'Organization', name: 'InvisionTech Group', url: 'https://visionecosystem.eu' },
      { '@type': 'Organization', name: 'Tecneva S.r.l.' },
    ],
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Università degli Studi di Ferrara' },
    knowsAbout: [...c.knowsAbout, 'SaaS', 'Vue.js', 'React', 'Node.js', 'Kotlin', '.NET', 'SQL Server', 'Oracle', 'Supabase', 'Stripe'],
  }
  const author = { '@id': person['@id'] }
  const site = {
    '@type': 'WebSite', '@id': home + '#website', name: person.name, url: home, inLanguage: ['it-IT', 'en'], author,
  }
  const serviceList = services(lang).map(({ name, text }) => ({
    '@type': 'Service', name, description: text, provider: author, areaServed: c.areaServed,
  }))
  const projectList = {
    '@type': 'ItemList',
    itemListElement: work(lang).map((w, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'CreativeWork', name: w.name, description: w.text, ...(w.url ? { url: w.url } : {}) },
    })),
  }
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [person, site, {
      '@type': types[page], '@id': url + '#page', url, name: title, description, inLanguage: c.inLanguage,
      isPartOf: { '@id': site['@id'] }, author,
      mainEntity: page === 'servizi' ? serviceList : page === 'lavori' ? projectList : author,
    }],
  }
  const head = renderToStaticMarkup(<>
    <title>{title}</title>
    <script dangerouslySetInnerHTML={{ __html: pickScript(lang, PATHS[other(lang)][page]) }} />
    {intro}
    {!page && <>
      <link rel="preload" as="image" type="image/webp" href="/poster-mobile.webp" media="(orientation: portrait)" fetchPriority="high" />
      <link rel="preload" as="image" type="image/webp" href="/poster.webp" media="(orientation: landscape)" fetchPriority="high" />
    </>}
    <meta name="description" content={description} />
    <meta name="author" content={person.name} />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href={url} />
    <link rel="alternate" hrefLang="it" href={abs('it', page)} />
    <link rel="alternate" hrefLang="en" href={abs('en', page)} />
    {/* every language but Italian gets the English page */}
    <link rel="alternate" hrefLang="x-default" href={abs('en', page)} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={person.name} />
    <meta property="og:locale" content={c.locale} />
    <meta property="og:locale:alternate" content={copy[other(lang)].locale} />
    <meta property="og:url" content={url} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={image} />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={c.alt} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={c.alt} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
  </>)
  const app = renderToString(page ? <Info page={page} lang={lang} /> : <App lang={lang} />)
  return { head, app }
}
