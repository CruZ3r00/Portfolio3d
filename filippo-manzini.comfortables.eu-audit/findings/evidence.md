# Prove raccolte il 18 dicembre 2026

## Pagine (crawl completo, 8 HTML, 0 errori, identico alla sitemap)

| URL | Title (car.) | Description (car.) | H1 | Parole | Note |
|---|---|---|---|---|---|
| `/` | 50 | 148 | Filippo Manzini | 312 | ProfilePage |
| `/servizi/` | 49 | 154 | Siti web su misura | 236 | WebPage + Service |
| `/lavori/` | 49 | 155 | Lavori | 233 | CollectionPage + ItemList (6) |
| `/contatti/` | 54 | 142 | Parliamo | 42 | ContactPage, sottile |
| `/en/` | 47 | 144 | Filippo Manzini | 312 | ProfilePage |
| `/en/services/` | 53 | 149 | Custom websites | 277 | |
| `/en/work/` | 50 | 146 | Work | 237 | |
| `/en/contact/` | 55 | 147 | Let’s talk | 47 | sottile |

Su tutte: canonical verso sé stessa, 3 hreflang reciproci (`it`, `en`, `x-default` → EN), un solo blocco JSON-LD valido, nessuna immagine senza alt o dimensioni.

## Server

| Verifica | Risultato |
|---|---|
| HTTP → HTTPS | 301 in un salto |
| Protocollo | HTTP/2 (letto da Chrome), TLS 1.3 |
| Certificato | Let's Encrypt, scade il 14/03/2027 (86 giorni) |
| HSTS | `max-age=31536000`, senza `includeSubDomains` |
| Header `Server` | `nginx/1.24.0 (Ubuntu)`: la config del repo con `server_tokens off` non è sul server |
| `/index.html`, `/en/services/index.html` | 200 (copie; il canonical limita il danno) |
| URL inesistente | 404 di default di nginx, 162 B |
| `/404.html` | 200 con `noindex` (diventa interna con la config del repo) |
| `/favicon.ico` | 200 (era 404 il 15/12) |
| `/servizi` senza slash | 301 a `/servizi/` |
| Compressione GLB | gzip attivo (`filippo.glb` 639 → 549 KB) |
| Cache | asset con hash 1 anno, GLB e immagini 1 giorno, HTML `no-cache` |

## Prestazioni (laboratorio, Playwright con Chrome, nessun dato reale)

PageSpeed Insights non disponibile: quota gratuita senza chiave esaurita.

| Scenario | Richieste | Trasferiti | Primo contenuto | LCP | Scena 3D pronta |
|---|---|---|---|---|---|
| Desktop 1280×800, rete senza limiti | 18 | 1,35 MB | 0,54 s | 0,54 s (poster.webp) | circa 2,5 s |
| Telefono 412×823, Slow 4G 1,6 Mbps / 150 ms, CPU 4× | 18 | 1,36 MB | 1,2 s | 1,2 s (testo); il poster arriva a 2,7 s | circa 7,5 s |

Nello scenario telefono i tre preload GLB (750 KB) partono insieme a poster e JavaScript: `poster-mobile.webp` (61 KB) arriva a 2,7 s, `preload-helper.js` (106 KB) a 3,5 s. Vedi `fixes/03-mobile-preload.md`.

## Agenti e AI

- `robots.txt`: un gruppo `*` che permette tutto, sitemap dichiarata
- `llms.txt` e `/en/llms.txt` presenti e validi
- 352 parole leggibili senza JavaScript sulla home
- 404 vere, nessun catch-all

## Presenza nelle ricerche (WebSearch, strumento con sede negli USA)

| Ricerca | Il sito appare |
|---|---|
| "Filippo Manzini" sviluppatore full-stack Milano | No |
| filippo-manzini.comfortables.eu | No |
| Filippo Manzini full-stack developer Milan portfolio | No |
| sviluppatore freelance siti vetrina e-commerce Milano | No |
| realizzazione sito portfolio 3D sviluppatore web Milano | No |
| site:comfortables.eu Filippo Manzini | No |

## Profili

GitHub (API pubblica): `blog` = `https://www.linkedin.com/in/filippo-manzini`, bio "MSc Informatica, ramo videogiochi", `company` = TECNEVA S.r.l. Invariato rispetto al 15/12.
