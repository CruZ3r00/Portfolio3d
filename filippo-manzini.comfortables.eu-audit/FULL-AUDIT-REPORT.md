# Audit SEO: filippo-manzini.comfortables.eu

Data: 15 dicembre 2026 · Tipo: portfolio di uno sviluppatore freelance (brand personale, servizi a Milano) · **Punteggio: 77/100**

## In breve

Tecnicamente il sito è pulito. Tutte e 4 le pagine sono prerenderizzate, con canonical, title, description, Open Graph e JSON-LD corretti, HTTPS e header di sicurezza a posto, e la sitemap combacia con il crawl.
Il problema è un altro: **il sito non compare nelle ricerche**, né per il proprio dominio né per il nome, e nessun profilo esterno ci porta. Google non ha ancora un motivo per trovarlo.
La leva principale è quindi fuori dal codice. Prima Search Console, poi GitHub e LinkedIn che puntano al sito. Dopo, una pagina Servizi che risponda a prezzo, tempi ed esempi.

Tre ostacoli principali:
1. Indicizzazione non verificata e sito assente da 6 ricerche su 6
2. Nessun link in entrata dai tuoi profili, che in più si contraddicono (due URL LinkedIn diversi, "MSc" contro "in corso")
3. Servizi vende siti vetrina ed e-commerce ma non mostra prezzi, tempi né un sito consegnato a un cliente

## Copertura e limiti

| | |
|---|---|
| Pagine trovate dal crawl | 4 HTML, crawl completo, 0 errori |
| URL nella sitemap | 4 (identica al crawl) |
| Varianti di route provate | 31 (vedi `findings/routes.md`) |
| Strumenti usati | render_page, crawl_site, page_checks, transport_check, agentic_check, content_quality, keyword_discover, preload_check, screenshot desktop e mobile, curl, GitHub API, WebSearch |
| Non disponibili | Search Console, GA4, CrUX, PageSpeed Insights (quota gratuita esaurita), DataForSEO, Bing Webmaster, Common Crawl |

Le prestazioni sono una stima da un caricamento desktop nel browser integrato, non Core Web Vitals misurati. Le ricerche le fa uno strumento con sede negli USA: i risultati di Google Italia possono essere diversi.

## Punteggio per categoria

| Categoria | Peso | Punteggio | Punti | In una riga |
|---|---|---|---|---|
| SEO tecnica | 22% | 88 | 19,4 | Pulita; restano dettagli (duplicati `/index.html`, 404 di default) |
| Qualità dei contenuti | 23% | 62 | 14,3 | Testi autentici e specifici, ma Servizi è sottile e senza prove |
| SEO on-page | 20% | 80 | 16,0 | Title e description buoni; title di Servizi troppo lungo |
| Dati strutturati | 10% | 78 | 7,8 | Grafo valido; manca la lista dei progetti su /lavori/ |
| Prestazioni | 10% | 80 | 8,0 | Stima di laboratorio: TTFB 112 ms, CLS 0, 1,34 MB sulla home |
| Pronto per la ricerca AI | 10% | 70 | 7,0 | llms.txt e HTML leggibile, ma nessuna fonte esterna |
| Immagini | 5% | 85 | 4,3 | Alt e dimensioni ovunque; poster ancora in JPEG |
| **Totale** | | | **77** | |

## Parole chiave e domande

Volumi, difficoltà e posizioni **non sono misurati**: senza Search Console o strumenti a pagamento restano vuoti. La difficoltà è stimata da chi occupa i primi risultati.

| Parola chiave | Intento | Difficoltà stimata | Opportunità | Pagina | Azione |
|---|---|---|---|---|---|
| filippo manzini | Navigazionale | Bassa | Alta | / | Farsi indicizzare, link da GitHub e LinkedIn |
| filippo manzini sviluppatore | Navigazionale | Bassa | Alta | / | Già coperta da title e H1 |
| realizzazione siti web milano | Commerciale | Alta | Media | /servizi/ | Nuovo title + Google Business Profile |
| sviluppatore siti web freelance milano | Commerciale | Media | Media | /servizi/ | Ottimizzare |
| sito vetrina milano | Commerciale | Alta | Media | /servizi/ | Cosa è incluso, tempi, un esempio |
| quanto costa un sito vetrina | Informativo | Alta | Media | /servizi/ | Prezzo "a partire da" |
| sviluppo e-commerce milano | Commerciale | Alta | Bassa | /servizi/ | Esempio con Stripe e gestionale |
| e-commerce collegato al gestionale | Commerciale | Media | Media | /servizi/ | Il testo lo promette già |
| sito web per ristorante | Commerciale | Media | **Alta** | /servizi/ | Sezione dedicata: hai l'esperienza Comfortables |
| sito web per studio dentistico | Commerciale | Media | Media | /servizi/ | Sezione dedicata: Dental Comfortables |
| sito portfolio 3d | Commerciale | Bassa | **Alta** | /servizi/ | La home è la prova; in italiano ci sono soprattutto gig Fiverr |
| sviluppatore three.js italia | Commerciale | Bassa | Media | /servizi/ | Nominare three.js e WebGL |
| realizzazione siti web mantova | Commerciale | Media | **Alta** | /servizi/ | Nominare la zona di Mantova |
| siti web san benedetto po | Commerciale | Bassa | **Alta** | /servizi/ | L'indirizzo è già su /contatti/ |
| sviluppatore full stack milano | Commerciale | Media | Media | /lavori/ | Ottimizzare |
| technical project lead milano | Navigazionale | Bassa | Bassa | /lavori/ | Ottimizzare |
| software comande ristorante tempo reale | Commerciale | Media | Bassa | /lavori/ | Case study Comfortables |

Domande che chi compra un sito si fa prima di scrivere (dedotte, il box "Le persone chiedono anche" di Google non è leggibile da qui):

| Domanda | Risposta sul sito |
|---|---|
| Quanto costa un sito vetrina? | No |
| Quanto tempo serve? | No |
| Dominio e codice sono miei? | No |
| Serve la manutenzione? | No |
| Meglio WordPress o su misura? | No |
| Come si svolge il lavoro? | Sì ("Da dove partiamo?") |
| Si può collegare l'e-commerce al gestionale? | Sì, in parte |

## Concorrenti e lacune

Per "realizzazione siti web Milano freelance" i risultati sono quasi solo **directory**: profili su Clutch, partner Wix, Cronoshare, reteimprese, gig Fiverr. Esempi: Graphik Design (Clutch), GOonNET (reteimprese), Chiara Iannetta (partner Wix).

| | Il tuo sito | Concorrenti |
|---|---|---|
| Presenza nei risultati | Assente | Presenti tramite directory |
| Recensioni | Nessuna | Valutazioni sui profili |
| Siti consegnati a clienti | Nessuno mostrato | Portfolio di siti per PMI |
| Profondità tecnica | Prodotti full-stack, Stripe, OIDC, tempo reale, 3D | Soprattutto WordPress e Wix |
| Esperienza del sito | Film 3D a scroll, identità propria | Template |

Lacune, in ordine di priorità:
1. **Alta**: prezzi, tempi e cosa è incluso per ogni servizio
2. **Alta**: almeno un sito consegnato a un cliente come prova
3. **Media**: siti per ristoranti e studi dentistici, il tuo vantaggio reale rispetto ai concorrenti generici
4. **Media**: pagine case study per i progetti principali
5. **Media**: zona di Mantova, con meno concorrenza di Milano

## Ricerca AI ed entità

- **Crawler**: `robots.txt` ha un solo gruppo `*` che permette tutto, quindi GPTBot, ClaudeBot, PerplexityBot e Google-Extended sono ammessi. `llms.txt` è presente, corretto e completo.
- **Agenti**: HTML leggibile senza JavaScript (356 parole sulla home), 404 vere. Tutti i controlli P0 e P1 sono superati o solo informativi.
- **Verifica di presenza (proxy WebSearch, 15/12/2026)**:

| Ricerca | Tipo | Il sito appare |
|---|---|---|
| "Filippo Manzini" sviluppatore full-stack Milano | Nome | No |
| filippo-manzini.comfortables.eu | Nome | No |
| sviluppatore freelance siti vetrina e-commerce Milano | Categoria | No |
| realizzazione sito portfolio 3D sviluppatore web Milano | Caso d'uso | No |
| realizzazione siti web Milano freelance | Categoria | No |
| quanto costa un sito vetrina 2026 | Caso d'uso | No |

- **Coerenza tra profili**:

| Profilo | Linka il sito | Problema |
|---|---|---|
| GitHub (CruZ3r00) | No | Il campo Website punta a `linkedin.com/in/filippo-manzini`, diverso dall'URL LinkedIn del sito. La bio dice "MSc Informatica", il sito dice magistrale in corso. |
| LinkedIn | Non verificabile (serve login) | Due URL in circolazione: `/in/filippo-manzini-b45519331/` e `/in/filippo-manzini` |
| comfortables.eu | No | Il prodotto che hai sviluppato non ti cita |

## Correzioni pronte (file completi in `fixes/`)

1. **Search Console + Bing**: procedura in `fixes/06-copy-and-offsite.md` §1
2. **GitHub**: campo Website → `https://filippo-manzini.comfortables.eu/`, bio allineata a "in corso"
3. **Lista progetti su /lavori/**, in `src/prerender.tsx`:
   ```ts
   mainEntity: page === 'servizi' ? serviceList
     : page === 'lavori' ? { '@type': 'ItemList', itemListElement: work.map((w, i) => ({
         '@type': 'ListItem', position: i + 1,
         item: { '@type': 'CreativeWork', name: w.name, description: w.text, ...(w.url ? { url: w.url } : {}) } })) }
     : author,
   ```
4. **Title di Servizi**: `Realizzazione siti web a Milano | Filippo Manzini` (49 caratteri)
5. **nginx**: 301 da `/index.html`, pagina 404 e `server_tokens off`, in `fixes/03-nginx-snippet.conf` e `fixes/04-404.html`

## Risultati per categoria

### SEO tecnica (88)
Cosa funziona:
- HTTP→HTTPS in un salto
- TLS 1.3
- HSTS e header di sicurezza su ogni risposta
- Prerender completo
- Canonical self ovunque
- Redirect 301 per lo slash finale e 404 vere
- Nessun file sorgente esposto
- Cache corretta (HTML senza cache, asset con hash per un anno)

| Gravità | Problema | Correzione |
|---|---|---|
| Bassa | `/index.html` e `/servizi/index.html` rispondono 200 (copie) | 301 basato su `$request_uri` |
| Bassa | La 404 è quella di default di nginx (162 B, senza link) | `public/404.html` + `error_page` |
| Bassa | `favicon.ico`, `apple-touch-icon.png` e manifest danno 404 | Esportarli in `public/` |
| Bassa | L'header `Server` mostra nginx/1.24.0; nessuna CSP | `server_tokens off` |
| Bassa | Sitemap senza `lastmod` | Facoltativo, solo se accurato |

### Contenuti (62)
Cosa funziona: testi in prima persona con nomi, date e tecnologie reali (qualità 86-93/100, nessun riempitivo), e una storia che nessun concorrente può copiare.

| Gravità | Problema | Correzione |
|---|---|---|
| **Alta** | Servizi (236 parole) non dice prezzo, tempi, cosa è incluso né cosa succede dopo | Un paragrafo per servizio (prezzi e tempi DA CONFERMARE) |
| **Alta** | Vendi siti vetrina ed e-commerce, ma /lavori/ mostra solo SaaS e consulenza | Un esempio concreto per ogni servizio |
| Media | Nessuna pagina per progetto | Case study per Comfortables e Dental Comfortables |
| Bassa | Contatti ha 29 parole | Una riga su cosa scrivere e sui tempi di risposta |
| Bassa | Dichiari "Europa e mondo" ma il sito è solo in italiano | Versione inglese con hreflang, o ridimensionare la frase |

### On-page (80)

| Gravità | Problema | Correzione |
|---|---|---|
| Media | Title di Servizi di 63 caratteri | Vedi le correzioni pronte |
| Bassa | Il testo del racconto in home ha opacity 0 fino allo scroll | Nessuna azione: le parole chiave sono nell'hero visibile |
| Bassa | I link del menu si leggono "01 Il film" e "Il film" non descrive la home | Numeri come contatori CSS; "Home" o "Il mio percorso" |
| Bassa | Nei link Contatti etichetta e valore sono attaccati ("Emailfilippomanzini02@…") | Uno spazio tra `span` e `strong` in `Channel` |

### Dati strutturati (78)
Il grafo è già valido e collegato tramite `@id`: ProfilePage in home, Service su /servizi/, ContactPage su /contatti/.

| Gravità | Problema | Correzione |
|---|---|---|
| Media | /lavori/ ha una CollectionPage senza `mainEntity` | ItemList dei 6 progetti |
| Media | Due URL LinkedIn diversi tra schema e GitHub | Sceglierne uno (DA CONFERMARE) |
| Bassa | Person non ha il telefono che compare in Contatti | Aggiungere `telephone` |

### Prestazioni (80, stima)
Home: 1,34 MB in 13 richieste (modello 3D 658 KB, JS 453 KB, poster 137 KB). Three.js è caricato dopo il poster, che ha `fetchpriority=high`. TTFB 112 ms, CLS 0.

| Gravità | Problema | Correzione |
|---|---|---|
| Info | Nessun dato reale né Lighthouse | Chiave API Google e nuovo test PageSpeed su mobile |
| Bassa | Il poster LCP è JPEG (139,6 KB desktop, 126,1 KB mobile) | AVIF/WebP nel `<picture>` |
| Bassa | Nessuna speculation rule | Facoltativo: prefetch delle tre pagine secondarie |

### Immagini (85)
Ogni immagine ha alt in italiano e dimensioni. `og.jpg` è 1200×630, 99,6 KB. Resta solo la conversione dei poster.

### Supplementari
- **Backlink**: non misurati (nessun dato Common Crawl o Bing). Osservato: nessuno dei tuoi profili né dei siti collegati punta al dominio.
- **SXO**: /servizi/ compete con directory e agenzie che mostrano prezzi, recensioni e portfolio clienti. Sono i tre segnali che mancano.
- **Mobile**: hero, CTA e menu sono visibili sopra la piega a 375 px. I punti della mappa sono 24×44 px e rispettano WCAG 2.2 AA. Screenshot in `screenshots/`.

## Fonti delle ricerche

- [onsiter.com](https://onsiter.com/contractor/full-stack-web-developer-milano-metropolitan-city-of-milan-italy~tu3udhrjz2x8wuz7tpbwz7), [it.semrush.com](https://it.semrush.com/agencies/list/web-development/ecommerce/milan/mid-business), [agencies.semrush.com](https://agencies.semrush.com/it/list/web-development/milan/)
- [clutch.co/profile/graphik-design](https://clutch.co/profile/graphik-design), [reteimprese.it/224160](https://www.reteimprese.it/224160), [wix.com partner Chiara Iannetta](https://www.wix.com/studio/community/partners/chiara-iannetta), [cronoshare.it](https://www.cronoshare.it/croner-978776-mirko-doratiotto)
- [it.fiverr.com (three.js)](https://it.fiverr.com/sandeepv18/create-interacive-websites-using-threejs-react-gsap-next-js), [awwwards.com/vacuumstudio](https://www.awwwards.Com/vacuumstudio/)
- [punto-informatico.it](https://www.punto-informatico.it/quanto-costa-un-sito-web/), [shopify.com](https://www.shopify.com/it/blog/quanto-costa-un-sito-web), [hostinger.com](https://www.hostinger.com/it/tutorial/quanto-costa-un-sito-web)
