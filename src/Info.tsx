import { lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import Lenis from 'lenis'
import FilmLoader from './FilmLoader'
import Navigation, { Arrow, Cursor, EMAIL, GITHUB, LINKEDIN } from './Navigation'
import Topography from './gl/Loader'
import Scene from './gl/Scene'
import { PATHS, type Lang, type Page } from './i18n'
import { faq, services } from './services'
import { work } from './work'
import type { Pose } from './world/portraitRig'

const Portrait = lazy(() => import('./world/Portrait'))
const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const it = {
  film: 'Il film',
  talk: 'Parliamone',
  work: {
    title: 'Lavori',
    intro: 'Sviluppo software per ristoranti, studi dentistici e trasporti pubblici. In InvisionTech coordino lo sviluppo di tre prodotti.',
    list: 'Progetti ed esperienze',
  },
  services: {
    eyebrow: 'Filippo Manzini · Milano',
    title: <>Siti web <br />su misura</>,
    intro: 'Realizzo siti vetrina, portfolio ed e-commerce. Seguo il progetto dalla prima bozza alla pubblicazione. Lavoro da Milano, in tutta Italia, in Europa e nel resto del mondo.',
    cta: 'Raccontami il tuo progetto',
    alt: 'Il mio avatar alla scrivania nella scena iniziale del portfolio',
    sample: 'Esplora il mio portfolio 3D',
    method: 'Metodo',
    start: 'Da dove partiamo?',
    steps: 'Dimmi a chi ti rivolgi, cosa vorresti che facesse chi visita il sito e quali materiali hai già. Ti propongo una struttura e concordiamo tempi e preventivo. Poi rivediamo insieme una prima versione, la proviamo su telefono e computer e la mettiamo online.',
    diary: (link: ReactNode) => <>Su {link} racconterò come nasce ogni progetto, dalle prime scelte al prodotto finito. Il prezzo lo svelerò alla fine del post.</>,
    faq: 'Domande frequenti',
    mine: 'I miei lavori',
  },
  contact: {
    name: 'Contatti',
    title: 'Parliamo',
    lead: 'Raccontami cosa vorresti realizzare, a chi si rivolge e per quando ti serve.',
    copy: 'Copia indirizzo email', copied: 'Email copiata', select: 'Seleziona l’indirizzo per copiarlo',
    phone: 'Telefono', messages: 'Messaggi', milan: 'Milano',
  },
}

const en: typeof it = {
  film: 'The film',
  talk: 'Let’s talk',
  work: {
    title: 'Work',
    intro: 'I build software for restaurants, dental practices and public transport. At InvisionTech I lead the development of three products.',
    list: 'Projects and experience',
  },
  services: {
    eyebrow: 'Filippo Manzini · Milan',
    title: <>Custom <br />websites</>,
    intro: 'I build business websites, portfolios and online stores. I follow each project from the first draft to launch. I work from Milan, across Italy, Europe and the rest of the world.',
    cta: 'Tell me about your project',
    alt: 'My avatar at the desk in the opening scene of the portfolio',
    sample: 'Explore my 3D portfolio',
    method: 'Method',
    start: 'Where do we start?',
    steps: 'Tell me who you want to reach, what you would like visitors to do on the site and what material you already have. I propose a structure and we agree on timing and a quote. Then we review a first version together, test it on phone and computer and put it online.',
    diary: link => <>On {link} I will share how each project comes together, from the first choices to the finished product. I will reveal the price at the end of the post.</>,
    faq: 'Frequently asked questions',
    mine: 'My work',
  },
  contact: {
    name: 'Contact',
    title: 'Let’s talk',
    lead: 'Tell me what you would like to build, who it is for and when you need it.',
    copy: 'Copy email address', copied: 'Email copied', select: 'Select the address to copy it',
    phone: 'Phone', messages: 'Messages', milan: 'Milan',
  },
}

type Copy = typeof it

function Figure({ pose = 'hold' }: { pose?: Pose }) {
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState<boolean | null>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true)
      else setVisible(previous => previous === null ? null : false)
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="portrait" aria-hidden="true" ref={box}>
      {pose !== 'no' && <div className="portrait__orbit"><i /><i /></div>}
      {visible !== null && <Scene><Portrait pose={pose} still={reduced} visible={visible} /></Scene>}
    </div>
  )
}

function Work({ lang, t }: { lang: Lang; t: Copy }) {
  const list = useRef<HTMLOListElement>(null)
  const items = work(lang)
  useEffect(() => {
    if (reduced) return
    const reveal = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add('arrived')
        reveal.unobserve(e.target)
      }
    }, { rootMargin: '0px 0px -3% 0px' })
    for (const row of list.current!.children) reveal.observe(row)
    return () => reveal.disconnect()
  }, [])
  return (
    <main className="work sheet">
      <div className="work__intro">
        <div className="intro">
          <p className="eyebrow">Filippo Manzini</p>
          <h1>{t.work.title}</h1>
          <p className="intro__copy">{t.work.intro}</p>
        </div>
        <Figure />
      </div>
      <section aria-labelledby="archive">
        <h2 className="index-title" id="archive">{t.work.list} <span>{items.length}</span></h2>
        <ol className="work__list" ref={list}>
          {items.map(item => (
            <li key={item.name}>
              <span className="work__date">{item.date}</span>
              <div>
                <h3>{item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.name}<Arrow /></a> : item.name}</h3>
                <p className="work__role">{item.role}</p>
              </div>
              <div>
                <p>{item.text}</p>
                <p className="work__tech">{item.tags}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <footer className="work__footer">
        <a href={PATHS[lang]['']}>{t.film}</a>
        <a href={PATHS[lang].contatti}>{t.talk} <Arrow /></a>
      </footer>
    </main>
  )
}

function Services({ lang, t }: { lang: Lang; t: Copy }) {
  const s = t.services
  return (
    <main className="work sheet services">
      <div className="work__intro">
        <div className="intro">
          <p className="eyebrow">{s.eyebrow}</p>
          <h1>{s.title}</h1>
          <p className="intro__copy">{s.intro}</p>
          <a className="btn btn--primary" href={PATHS[lang].contatti}>{s.cta}</a>
        </div>
        <a className="sample" href={PATHS[lang]['']}>
          <picture>
            <source srcSet="/poster.webp" type="image/webp" />
            <img src="/poster.jpg" width="1280" height="800" alt={s.alt} />
          </picture>
          <span>{s.sample} <Arrow /></span>
        </a>
      </div>
      <ol className="work__list">
        {services(lang).map(({ name, text }, i) => (
          <li key={name}>
            <span className="work__date" aria-hidden="true">0{i + 1}</span>
            <h2>{name}</h2>
            <div><p>{text}</p></div>
          </li>
        ))}
        <li>
          <span className="work__date">{s.method}</span>
          <h2>{s.start}</h2>
          <div>
            <p>{s.steps}</p>
            <p>{s.diary(<a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a>)}</p>
          </div>
        </li>
      </ol>
      <section className="faq" aria-labelledby="faq">
        <h2 id="faq">{s.faq}</h2>
        <div>
          {faq(lang).map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="work__footer">
        <a href={PATHS[lang].lavori}>{s.mine}</a>
        <a href={PATHS[lang].contatti}>{t.talk} <Arrow /></a>
      </footer>
    </main>
  )
}

function CopyEmail({ t }: { t: Copy['contact'] }) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 2400)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button className="copy-email" type="button" aria-label={t.copy} title={t.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(EMAIL)
          setStatus(t.copied)
        } catch {
          setStatus(t.select)
        }
      }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {status === t.copied ? <path d="m3 13 6 6L21 5" /> : <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M5 16H3V3h12v2" /></>}
      </svg>
      <span role="status">{status}</span>
    </button>
  )
}

function Channel({ label, href, children, extra }: { label: string; href: string; children: ReactNode; extra?: ReactNode }) {
  const external = href.startsWith('https:')
  return (
    <div className="channel">
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
        <span>{label}</span>{' '}
        <strong>{children}</strong>
        <Arrow />
      </a>
      {extra}
    </div>
  )
}

const phone = '393457903167'
const map = (address: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address + ', Italia')

function Contacts({ t }: { t: Copy }) {
  const c = t.contact
  return (
    <main className="contact sheet" aria-label={c.name}>
      <div className="intro">
        <p className="eyebrow">Filippo Manzini · {c.name}</p>
        <h1>{c.title}</h1>
        <p className="intro__copy">{c.lead}</p>
      </div>
      <Figure pose="call" />
      <address className="channels">
        <Channel label="Email" href={'mailto:' + EMAIL} extra={<CopyEmail t={c} />}>{EMAIL}</Channel>
        <div className="pair">
          <Channel label={c.phone} href={'tel:+' + phone}>+39 345 790 3167</Channel>
          <Channel label={c.messages} href={'https://wa.me/' + phone}>WhatsApp</Channel>
          <Channel label="LinkedIn" href={LINKEDIN}>Filippo Manzini</Channel>
          <Channel label="GitHub" href={GITHUB}>CruZ3r00</Channel>
          <Channel label={c.milan} href={map('Viale Zara 118, Milano')}>Viale Zara 118</Channel>
          <Channel label="San Benedetto Po" href={map('Via Roma 12, San Benedetto Po, MN')}>Via Roma 12</Channel>
        </div>
      </address>
    </main>
  )
}

const links = (lang: Lang, names: string[]) =>
  Object.values(PATHS[lang]).map((href, i) => <a key={href} href={href}>{names[i]}</a>)

// nginx answers every wrong address with this one page, so it speaks both languages.
export function Missing() {
  const four = 'M0 226L164 5H278V211H316V286H278V365H184V286H0ZM94 211H184V89Z'
  const number = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (reduced) return
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const x = e.clientX / innerWidth * 2 - 1
      const y = e.clientY / innerHeight * 2 - 1
      number.current!.style.transform = `translate(${x * 2.4}%, ${y * 4}%) rotateX(${-y * 9}deg) rotateY(${x * 11}deg)`
    }
    const reset = () => { number.current!.style.transform = '' }
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [])
  return (
    <div className="info error-page">
      <FilmLoader lang="it" />
      <main className="missing sheet">
        <p className="eyebrow">Filippo Manzini · 404</p>
        <div className="missing__art" aria-hidden="true">
          <svg ref={number} viewBox="0 0 1000 370" preserveAspectRatio="none">
            <defs>
              <linearGradient id="red" x2="0" y2="1">
                <stop stopColor="#ff5144" /><stop offset="1" stopColor="#c61221" />
              </linearGradient>
            </defs>
            <g fill="url(#red)" fillRule="evenodd">
              <path d={four} />
              <path d="M500 0C383 0 331 74 331 185S383 370 500 370S669 296 669 185S617 0 500 0ZM500 78C545 78 568 112 568 185S545 292 500 292S432 258 432 185S455 78 500 78Z" />
              <path d={four} transform="translate(684)" />
            </g>
          </svg>
          <Figure pose="no" />
        </div>
        <div className="intro">
          <h1>Pagina non trovata</h1>
          <p className="intro__copy">Questo indirizzo non esiste o è stato spostato.</p>
          <nav aria-label="Pagine del sito">{links('it', ['Home', 'Servizi', 'Lavori', 'Contatti'])}</nav>
        </div>
        <section lang="en">
          <h2>Page not found</h2>
          <p>This address does not exist or has moved.</p>
          <nav aria-label="Site pages">{links('en', ['Home', 'Services', 'Work', 'Contact'])}</nav>
        </section>
      </main>
      <Cursor />
    </div>
  )
}

export default function Info({ page, lang }: { page: Page; lang: Lang }) {
  const contact = page === 'contatti'
  const t = lang === 'en' ? en : it
  const engine = useRef<Lenis | null>(null)
  useEffect(() => {
    if (reduced || contact) return
    const scroll = new Lenis({ autoRaf: true, lerp: 0.125 })
    engine.current = scroll
    return () => {
      scroll.destroy()
      engine.current = null
    }
  }, [contact])
  return (
    <div className="info">
      <FilmLoader lang={lang} />
      <Topography />
      <Navigation lang={lang} page={page} lenis={engine} />
      {contact ? <Contacts t={t} /> : page === 'servizi' ? <Services lang={lang} t={t} /> : <Work lang={lang} t={t} />}
    </div>
  )
}
