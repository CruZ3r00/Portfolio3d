import { lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import Lenis from 'lenis'
import Navigation, { Arrow, CONTACTS, EMAIL, GITHUB, LINKEDIN } from './Navigation'
import Topography from './gl/Loader'
import Scene from './gl/Scene'
import { services } from './services'
import { work } from './work'

const Portrait = lazy(() => import('./world/Portrait'))
const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Figure({ call = false }: { call?: boolean }) {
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
      <div className="portrait__orbit"><i /><i /></div>
      {visible !== null && <Scene><Portrait call={call} still={reduced} visible={visible} /></Scene>}
    </div>
  )
}

function Work() {
  const list = useRef<HTMLOListElement>(null)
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
          <h1>Lavori<span>.</span></h1>
          <p className="intro__copy">Sviluppo software per ristoranti, studi dentistici e trasporti pubblici. In InvisionTech coordino lo sviluppo di tre prodotti.</p>
        </div>
        <Figure />
      </div>
      <section aria-labelledby="archive">
        <h2 className="index-title" id="archive">Progetti ed esperienze <span>0{work.length}</span></h2>
        <ol className="work__list" ref={list}>
          {work.map(item => (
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
        <a href="/">Il film</a>
        <a href={CONTACTS}>Parliamone <Arrow /></a>
      </footer>
    </main>
  )
}

function Services() {
  return (
    <main className="work sheet services">
      <div className="work__intro">
        <div className="intro">
          <p className="eyebrow">Filippo Manzini · Milano</p>
          <h1>Siti web <br />su misura<span>.</span></h1>
          <p className="intro__copy">Realizzo siti vetrina, portfolio ed e-commerce. Seguo il progetto dalla prima bozza alla pubblicazione. Lavoro da Milano, in tutta Italia, in Europa e nel resto del mondo.</p>
          <a className="btn btn--primary" href={CONTACTS}>Raccontami il tuo progetto</a>
        </div>
        <a className="sample" href="/">
          <img src="/poster.jpg" width="1280" height="800" alt="Il mio avatar alla scrivania nella scena iniziale del portfolio" />
          <span>Esplora il mio portfolio 3D <Arrow /></span>
        </a>
      </div>
      <ol className="work__list">
        {services.map(({ name, text }, i) => (
          <li key={name}>
            <span className="work__date" aria-hidden="true">0{i + 1}</span>
            <h2>{name}</h2>
            <div><p>{text}</p></div>
          </li>
        ))}
        <li>
          <span className="work__date">Metodo</span>
          <h2>Da dove partiamo?</h2>
          <div>
            <p>Dimmi a chi ti rivolgi, cosa vorresti che facesse chi visita il sito e quali materiali hai già. Ti propongo una struttura e concordiamo tempi e preventivo. Poi rivediamo insieme una prima versione, la proviamo su telefono e computer e la mettiamo online.</p>
            <p>Su <a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a> racconterò come nasce ogni progetto, dalle prime scelte al prodotto finito. Il prezzo lo svelerò alla fine del post.</p>
          </div>
        </li>
      </ol>
      <footer className="work__footer">
        <a href="/lavori/">I miei lavori</a>
        <a href={CONTACTS}>Parliamone <Arrow /></a>
      </footer>
    </main>
  )
}

function CopyEmail() {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 2400)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button className="copy-email" type="button" aria-label="Copia indirizzo email" title="Copia indirizzo email"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(EMAIL)
          setStatus('Email copiata')
        } catch {
          setStatus('Seleziona l’indirizzo per copiarlo')
        }
      }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {status === 'Email copiata' ? <path d="m3 13 6 6L21 5" /> : <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M5 16H3V3h12v2" /></>}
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
        <span>{label}</span>
        <strong>{children}</strong>
        <Arrow />
      </a>
      {extra}
    </div>
  )
}

const phone = '393457903167'
const map = (address: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address + ', Italia')

function Contacts() {
  return (
    <main className="contact sheet" aria-label="Contatti">
      <div className="intro">
        <p className="eyebrow">Filippo Manzini · Contatti</p>
        <h1>Parliamo<span>.</span></h1>
      </div>
      <Figure call />
      <address className="channels">
        <Channel label="Email" href={'mailto:' + EMAIL} extra={<CopyEmail />}>{EMAIL}</Channel>
        <div className="pair">
          <Channel label="Telefono" href={'tel:+' + phone}>+39 345 790 3167</Channel>
          <Channel label="Messaggi" href={'https://wa.me/' + phone}>WhatsApp</Channel>
          <Channel label="LinkedIn" href={LINKEDIN}>Filippo Manzini</Channel>
          <Channel label="GitHub" href={GITHUB}>CruZ3r00</Channel>
          <Channel label="Milano" href={map('Viale Zara 118, Milano')}>Viale Zara 118</Channel>
          <Channel label="San Benedetto Po" href={map('Via Roma 12, San Benedetto Po, MN')}>Via Roma 12</Channel>
        </div>
      </address>
    </main>
  )
}

export default function Info({ page }: { page: string }) {
  const contact = page === 'contatti'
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
      <Topography />
      <Navigation current={contact ? CONTACTS : page === 'servizi' ? '/servizi/' : '/lavori/'} lenis={engine} />
      {contact ? <Contacts /> : page === 'servizi' ? <Services /> : <Work />}
    </div>
  )
}

