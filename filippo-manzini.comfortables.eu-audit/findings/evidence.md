# Prove raccolte il 18 dicembre 2026, pomeriggio (dopo il deploy di `911d976`)

## Pagine (crawl completo, 8 HTML, 0 errori, identico alla sitemap)

| URL | Title (car.) | Description (car.) | H1 | Parole | Schema della pagina |
|---|---|---|---|---|---|
| `/` | 50 | 148 | Filippo Manzini | 312 | ProfilePage |
| `/servizi/` | 49 | 154 | Siti web su misura | 581 (erano 236) | WebPage + 3 Service |
| `/lavori/` | 49 | 155 | Lavori | 233 | CollectionPage + ItemList (6) |
| `/contatti/` | 54 | 142 | Parliamo | 42 | ContactPage |
| `/en/` | 47 | 144 | Filippo Manzini | 312 | ProfilePage |
| `/en/services/` | 53 | 149 | Custom websites | 684 (erano 277) | WebPage + 3 Service |
| `/en/work/` | 50 | 146 | Work | 237 | CollectionPage + ItemList (6) |
| `/en/contact/` | 55 | 147 | Let’s talk | 47 | ContactPage |

Su tutte: canonical verso sé stessa, 3 hreflang reciproci (`it`, `en`, `x-default` → EN), un blocco JSON-LD valido, `worksFor` con InvisionTech Group e Tecneva S.r.l., nessun link interno rotto, tutte le risorse citate rispondono 200.

## Indirizzi e server

| Richiesta | Risultato |
|---|---|
| `/index.html`, `/index.html?x=1` | 301 a `/` |
| `/en/services/index.html` | 301 a `/en/services/` |
| `/servizi`, `/en`, `/en/work`, `/en/services`, `/en/contact` | 301 alla versione con slash |
| `/nonesiste`, `/a/b/c`, `/servizi.html`, `/en/servizi/`, `/SERVIZI/` | 404 con la pagina del sito (1782 B), `noindex`, nessun canonical |
| `/404.html` | 404 (interna) |
| `/.git/config`, `/.env`, `/package.json` | 404 |
| `/avatar/` | 403 di nginx (cartella senza elenco) |
| HTTP → HTTPS | 301 in un salto |
| Header `Server` | `nginx`, senza versione |
| HSTS | `max-age=31536000`, senza `includeSubDomains` |
| CSP | assente |
| Certificato | Let's Encrypt, scade il 14/03/2027 |

## Lingua e crawler (Chrome vero, sito online)

| Chi | Apre | Arriva a |
|---|---|---|
| User agent Googlebot smartphone, lingua `en-US`, senza WebGL | tutte e 8 le pagine | la stessa pagina, 8 su 8 |
| Persona, dispositivo in inglese | `/` | `/en/` |
| Persona, dispositivo in tedesco | `/servizi/` | `/en/services/` |
| Persona, dispositivo in italiano | `/en/work/` | `/lavori/` |
| Persona, dispositivo in italiano | `/` | `/` |
| Persona, dispositivo in francese | `/en/` | `/en/` |

Senza WebGL il titolo e i testi sono visibili in tutte le pagine e la home mostra il poster (`screenshots/home-googlebot-senza-webgl.png`). È una simulazione: solo Controllo URL in Search Console mostra cosa vede davvero Google.

## Resa

9 indirizzi (8 pagine e la 404) a 320, 390, 768 e 1280 px: nessuno scorrimento orizzontale e nessun errore in console, a parte il 404 della pagina 404. Albero di accessibilità di `/`, `/servizi/` e `/contatti/`: 100/100, nessun comando senza nome.

## Prestazioni (laboratorio, Chrome con Playwright, mediana di 3 caricamenti a freddo)

PageSpeed Insights non disponibile: quota gratuita senza chiave esaurita. Nessun dato reale.

| Pagina | Desktop: LCP | Desktop: CLS | Telefono lento: LCP | Telefono lento: CLS | Telefono lento: thread bloccato | Risposta a un tocco | Peso |
|---|---|---|---|---|---|---|---|
| `/` | 0,26 s | 0,005 | 1,05 s (testo) | 0,016 | 783 ms | 40 ms | 1,36 MB |
| `/servizi/` | 0,24 s | 0,010 | 1,40 s | 0,001 | 0 ms | 24 ms | 0,27 MB |
| `/lavori/` | 1,07 s | 0,000 | 1,40 s | 0,001 | 123 ms | 40 ms | 1,18 MB |
| `/contatti/` | 1,08 s | 0,000 | 1,36 s | 0,001 | 117 ms | 32 ms | 1,18 MB |

Telefono lento: 412×823, 1,6 Mbps, 150 ms, CPU 4 volte più lenta. Il tocco è stato fatto a pagina ferma, quindi non vale come INP reale. Le versioni inglesi usano gli stessi file e non sono state misurate.

Sulla home, nello scenario lento, il poster da 61 KB arriva a 2,6 s e React (106 KB) a 3,5 s, perché i tre modelli 3D (750 KB) scaricano insieme a loro. La scena è pronta in 6-8 s.

## Presenza nelle ricerche (WebSearch, strumento con sede negli USA)

| Ricerca | Il sito appare |
|---|---|
| "Filippo Manzini" sviluppatore full-stack Milano | No |
| filippo-manzini.comfortables.eu | No |
| Filippo Manzini full-stack developer Milan portfolio | No |
| Filippo Manzini (solo dentro comfortables.eu) | No, nessuna pagina |
| sviluppatore freelance siti vetrina e-commerce Milano | No |
| realizzazione sito portfolio 3D sviluppatore web Milano | No |
| quanto costa un sito vetrina 2026 prezzi freelance… | No |
| realizzazione siti web Mantova San Benedetto Po freelance | No |
| realizzazione sito web per ristorante Milano prezzo | No |
| sito web per studio dentistico realizzazione prezzo… | No |

Le prime sei sono quelle dell'audit del mattino, le ultime quattro sono nuove.

## Concorrenti verificati aprendo la pagina

- [GOonNET, Milano](https://www.reteimprese.it/224160): "sito vetrina da 1.500 euro, sito aziendale o per ristoranti da 2.500 euro, e-commerce da 4.500 euro"
- Scartati perché la pagina trovata non esiste più (404 o 410): Zunapro (ristoranti e studi dentistici), D. Svilenković (portfolio 3D a Milano), Meteora Web (Mantova)

## Profili

- GitHub (API pubblica): `blog` = `https://www.linkedin.com/in/filippo-manzini`, bio "MSc Informatica, ramo videogiochi", `company` = TECNEVA S.r.l., nessun social account. Ultima modifica del profilo: 13/12/2026.
- LinkedIn: tutti e due gli URL rispondono 999 a chi non ha fatto l'accesso, quindi non si può dire da qui quale sia quello giusto.
