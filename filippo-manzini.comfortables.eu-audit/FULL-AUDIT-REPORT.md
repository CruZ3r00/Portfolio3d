# Audit SEO: filippo-manzini.comfortables.eu

Data: 18 dicembre 2026 · Tipo: portfolio di uno sviluppatore freelance (brand personale, servizi a Milano) · **Punteggio: 82/100** (77 il 15 dicembre)

## In breve

Il codice ora è in ordine. Le 8 pagine (4 in italiano, 4 in inglese) hanno title, description, canonical, hreflang reciproci e uno schema completo, e la home pesa meno di prima.
Il problema del 15 dicembre però è rimasto: **il sito non compare in nessuna delle 6 ricerche**, nemmeno per il proprio dominio, e nessun profilo esterno ci porta. Il motivo non è nel codice.
La leva principale resta Search Console più i link da GitHub e LinkedIn. Poi una pagina Servizi che dica prezzo e tempi sul sito, invece di rimandarli a un post su LinkedIn.

Tre ostacoli principali:
1. Indicizzazione non verificata e sito assente da 6 ricerche su 6
2. GitHub punta ancora a un altro URL LinkedIn e dice "MSc" e "TECNEVA", mentre il sito dice "in corso" e "InvisionTech"
3. La config nginx corretta è nel repo ma non sul server: `/index.html` duplica la home, la 404 è quella di default, l'header mostra la versione di nginx

## Cosa è cambiato dal 15 dicembre

| Voce dell'audit precedente | Stato |
|---|---|
| ItemList dei 6 progetti su /lavori/ | **Fatto** |
| `telephone` sulla Person | **Fatto** |
| Title di Servizi a 49 caratteri | **Fatto** |
| Numeri del menu come contatori CSS, spazio nei link Contatti | **Fatto** |
| Versione inglese con hreflang (era "Bassa: dichiari Europa ma il sito è solo in italiano") | **Fatto**, con sitemap e `llms.txt` in inglese |
| `favicon.ico` e `apple-touch-icon.png` | **Fatto** |
| Poster in WebP | **Fatto** (137 → 53 KB desktop, 126 → 61 KB mobile) |
| 301 da `/index.html`, pagina 404, `server_tokens off` | **Nel repo, non sul server** |
| Search Console e Bing | Non verificabile da qui; nessun file di verifica nel sito |
| GitHub e LinkedIn verso il sito | **Non fatto** |
| Prezzi, tempi e cosa è incluso in Servizi | **Non fatto** |
| Case study, un sito consegnato a un cliente | Non fatto |
| Etichetta "Il film" nel menu | Non fatto |

## Copertura e limiti

| | |
|---|---|
| Pagine trovate dal crawl | 8 HTML, crawl completo, 0 errori |
| URL nella sitemap | 8, identica al crawl, con 24 alternative hreflang |
| Strumenti usati | render_page, crawl_site, sitemap_discovery, page_checks (8 pagine), content_quality, transport_check, agentic_check, keyword_discover, preload_check, capture_screenshot, Playwright con Chrome (rete e CPU rallentate), curl, GitHub API, WebSearch |
| Non disponibili | Search Console, GA4, CrUX, PageSpeed Insights (quota gratuita senza chiave esaurita), DataForSEO, Bing Webmaster, Common Crawl |

Le prestazioni sono misure di laboratorio, non Core Web Vitals reali. Le ricerche le fa uno strumento con sede negli USA: Google Italia può dare risultati diversi. Le prove complete sono in `findings/evidence.md`.

## Punteggio per categoria

| Categoria | Peso | Punteggio | Punti | In una riga |
|---|---|---|---|---|
| SEO tecnica | 22% | 90 | 19,8 | Hreflang corretti e crawl pulito; la config nginx giusta non è ancora sul server |
| Qualità dei contenuti | 23% | 66 | 15,2 | Versione inglese e testi autentici, ma Servizi non dice prezzo né tempi |
| SEO on-page | 20% | 88 | 17,6 | Tutti i title tra 47 e 55 caratteri, description tra 142 e 155 |
| Dati strutturati | 10% | 90 | 9,0 | Grafo completo in IT e EN; resta solo l'URL LinkedIn da allineare |
| Prestazioni | 10% | 84 | 8,4 | LCP 0,54 s su desktop; su Slow 4G il poster arriva a 2,7 s |
| Pronto per la ricerca AI | 10% | 72 | 7,2 | Tutto a posto lato sito, ma nessuna fonte esterna ti cita |
| Immagini | 5% | 92 | 4,6 | WebP con fallback JPEG, alt e dimensioni ovunque |
| **Totale** | | | **81,8 → 82** | |

## Parole chiave e domande

Volumi, difficoltà e posizioni **non sono misurati**: senza Search Console o strumenti a pagamento restano vuoti. La difficoltà è stimata da chi occupa i primi risultati. "Assente" vuol dire non trovato nei primi risultati di WebSearch.

| Parola chiave | Intento | Difficoltà stimata | Opportunità | Pagina | Posizione | Azione |
|---|---|---|---|---|---|---|
| filippo manzini | Navigazionale | Bassa | Alta | / | Assente | Search Console, link da GitHub e LinkedIn |
| filippo manzini sviluppatore | Navigazionale | Bassa | Alta | / | Assente | Già in title e H1 |
| filippo manzini developer | Navigazionale | Bassa | Media | /en/ | Assente | Già in title e H1 della versione inglese |
| realizzazione siti web milano | Commerciale | Alta | Media | /servizi/ | Non verificata | Title già allineato; servono prezzi e prove |
| sviluppatore siti web freelance milano | Commerciale | Media | Media | /servizi/ | Non verificata | Ottimizzare |
| sito vetrina milano | Commerciale | Alta | Media | /servizi/ | Non verificata | Cosa è incluso, tempi, un esempio |
| quanto costa un sito vetrina | Informativo | Alta | Media | /servizi/ | Non verificata | Prezzo "a partire da" sulla pagina |
| sviluppo e-commerce milano | Commerciale | Alta | Bassa | /servizi/ | Non verificata | Esempio con Stripe e gestionale |
| e-commerce collegato al gestionale | Commerciale | Media | Media | /servizi/ | Non verificata | Il testo lo promette già: aggiungere un esempio |
| sito web per ristorante | Commerciale | Media | **Alta** | /servizi/ | Non verificata | Sezione dedicata: hai l'esperienza Comfortables |
| sito web per studio dentistico | Commerciale | Media | Media | /servizi/ | Non verificata | Sezione dedicata: Dental Comfortables |
| sito portfolio 3d | Commerciale | Bassa | **Alta** | /servizi/ | Assente | La home è la prova; in italiano ci sono soprattutto gig Fiverr |
| three.js developer italy | Commerciale | Bassa | Media | /en/services/ | Non verificata | Nominare three.js e WebGL |
| realizzazione siti web mantova | Commerciale | Media | **Alta** | /servizi/ | Non verificata | Nominare la zona di Mantova |
| siti web san benedetto po | Commerciale | Bassa | **Alta** | /contatti/ | Non verificata | L'indirizzo è già nel title di Contatti |
| sviluppatore full stack milano | Commerciale | Media | Media | /lavori/ | Assente | Ottimizzare |
| full-stack developer milan | Commerciale | Media | Media | /en/work/ | Assente | Ottimizzare |
| technical project lead milano | Navigazionale | Bassa | Bassa | /lavori/ | Non verificata | Ottimizzare |
| software comande ristorante tempo reale | Commerciale | Media | Bassa | /lavori/ | Non verificata | Case study Comfortables |

Domande che chi compra un sito si fa prima di scrivere (dedotte: il box "Le persone chiedono anche" di Google non è leggibile da qui):

| Domanda | Risposta sul sito |
|---|---|
| Quanto costa un sito vetrina? | No: "Il prezzo lo svelerò alla fine del post" rimanda a LinkedIn |
| Quanto tempo serve? | No |
| Dominio e codice sono miei? | No |
| Serve la manutenzione? | No |
| Meglio WordPress o su misura? | No |
| Come si svolge il lavoro? | Sì ("Da dove partiamo?") |
| Si può collegare l'e-commerce al gestionale? | Sì, in parte |
| Avete un esempio di portfolio 3D? | Sì (link "Esplora il mio portfolio 3D", nuovo) |

## Concorrenti e lacune

Per le ricerche di categoria i risultati sono quasi solo **directory e marketplace**: directory di agenzie su Semrush, gig su Fiverr, profili su Twine e Malt, annunci su Jooble. Per "portfolio 3D" compaiono gig Three.js su Fiverr e l'agenzia milanese My Web Lab su Awwwards.

| | Il tuo sito | Concorrenti |
|---|---|---|
| Presenza nei risultati | Assente | Presenti tramite directory |
| Prezzi e tempi | Non indicati | Indicati su Fiverr e Malt (per esempio una tariffa giornaliera) |
| Siti consegnati a clienti | Nessuno mostrato | Portfolio di siti per PMI |
| Profondità tecnica | Prodotti full-stack, Stripe, OIDC, tempo reale, 3D | Soprattutto WordPress e Wix |
| Esperienza del sito | Film 3D a scroll in due lingue | Template |

Lacune, in ordine di priorità:
1. **Alta**: prezzo "a partire da", tempi e cosa è incluso per ogni servizio, sulla pagina
2. **Alta**: almeno un sito consegnato a un cliente come prova
3. **Media**: siti per ristoranti e studi dentistici, il tuo vantaggio reale sui concorrenti generici
4. **Media**: pagine case study per i progetti principali
5. **Media**: zona di Mantova, con meno concorrenza di Milano

## Ricerca AI ed entità

- **Crawler**: `robots.txt` ha un solo gruppo `*` che permette tutto, quindi GPTBot, ClaudeBot, PerplexityBot e Google-Extended sono ammessi.
- **llms.txt**: presente in italiano e in inglese, valido.
- **Agenti**: HTML leggibile senza JavaScript (352 parole sulla home), 404 vere. Tutti i controlli P0 e P1 sono superati o solo informativi.
- **Verifica di presenza (proxy WebSearch, 18/12/2026)**:

| Ricerca | Tipo | Il sito appare |
|---|---|---|
| "Filippo Manzini" sviluppatore full-stack Milano | Nome | No |
| filippo-manzini.comfortables.eu | Nome | No |
| Filippo Manzini full-stack developer Milan portfolio | Nome (EN) | No |
| sviluppatore freelance siti vetrina e-commerce Milano | Categoria | No |
| realizzazione sito portfolio 3D sviluppatore web Milano | Caso d'uso | No |
| site:comfortables.eu Filippo Manzini | Nome | No |

- **Coerenza tra profili**:

| Profilo | Linka il sito | Problema |
|---|---|---|
| GitHub (CruZ3r00) | No | Website punta a `linkedin.com/in/filippo-manzini`, diverso dall'URL nello schema. Bio "MSc Informatica" contro "magistrale in corso" del sito. Company "TECNEVA S.r.l." contro `worksFor: InvisionTech Group`. |
| LinkedIn | Non verificabile (serve login) | Due URL in circolazione: `/in/filippo-manzini-b45519331/` e `/in/filippo-manzini` |
| comfortables.eu | No | Il prodotto che hai sviluppato non ti cita |

## Correzioni pronte (file completi in `fixes/`)

1. **nginx sul server** (`fixes/01-nginx-deploy.md`):
   ```bash
   git pull --ff-only && bash deploy/deploy.sh   # chiede conferma prima di cambiare nginx
   ```
2. **GitHub**: Website → `https://filippo-manzini.comfortables.eu/`, bio allineata a "in corso" (`fixes/02-copy-and-offsite.md` §2)
3. **Search Console + Bing**: procedura in `fixes/02-copy-and-offsite.md` §1
4. **Servizi**: struttura "incluso / tempi / da € / dopo la pubblicazione" per ogni servizio (`fixes/02-copy-and-offsite.md` §4, valori DA CONFERMARE)
5. **Preload mobile** (esperimento, `fixes/03-mobile-preload.md`): `media="(min-width: 768px)"` sui tre preload GLB in `src/prerender.tsx`

## Risultati per categoria

### SEO tecnica (90)
Cosa funziona:
- HTTP→HTTPS in un salto
- HTTP/2 e TLS 1.3
- HSTS e header di sicurezza
- Prerender di tutte e 8 le pagine
- Canonical verso sé stessa ovunque
- Hreflang reciproci con `x-default`
- Sitemap con alternative
- 301 per lo slash finale
- `favicon.ico` ora risponde 200
- gzip anche sui GLB
- Cache corretta

| Gravità | Problema | Correzione |
|---|---|---|
| Media | La config nginx del repo non è sul server: `/index.html` e `/en/services/index.html` rispondono 200 (copie), la 404 è quella di nginx (162 B), l'header dice `nginx/1.24.0 (Ubuntu)` | `fixes/01-nginx-deploy.md` |
| Bassa | `/404.html` risponde 200 se aperto direttamente (ha `noindex`, quindi nessun danno) | Si risolve con la stessa config (`internal`) |
| Bassa | Nessuna CSP; HSTS senza `includeSubDomains` | Facoltativo: il dominio padre è di Comfortables, non toccarlo da qui |
| Info | Sitemap senza `lastmod` | Facoltativo, solo se accurato |

### Contenuti (66)
Cosa funziona:
- Testi in prima persona con nomi, date e tecnologie reali (qualità 76-92/100, nessun riempitivo, nessuno schema tipico dell'AI)
- Una versione inglese completa
- Il link al portfolio 3D come prova del servizio "Portfolio"

| Gravità | Problema | Correzione |
|---|---|---|
| **Alta** | Servizi (236 parole) non dice prezzo, tempi, cosa è incluso né cosa succede dopo. La frase nuova "Il prezzo lo svelerò alla fine del post" sposta la risposta su LinkedIn | Rispondere sulla pagina, il post resta come racconto |
| **Alta** | Vendi siti vetrina ed e-commerce, ma /lavori/ mostra solo SaaS e consulenza | Un esempio concreto per ogni servizio |
| Media | Nessuna pagina per progetto | Case study per Comfortables e Dental Comfortables |
| Bassa | Contatti ha 42 parole (EN 47) | Una riga sui tempi di risposta e su cosa scrivere |

### On-page (88)

| Gravità | Problema | Correzione |
|---|---|---|
| Bassa | La voce del menu verso la home si chiama "Il film" / "The film" | "Il mio percorso" / "My story" (`fixes/02-copy-and-offsite.md` §5) |
| Info | "filippo manzini" e "san benedetto po" compaiono in title di due pagine | Sono le coppie IT/EN, già distinte da hreflang: nessuna azione |

### Dati strutturati (90)
Il grafo è valido e collegato tramite `@id` in entrambe le lingue:
- ProfilePage in home
- Service su /servizi/
- CollectionPage con ItemList dei 6 progetti su /lavori/
- ContactPage su /contatti/
- Person con telefono, email, indirizzo, università e datore di lavoro

| Gravità | Problema | Correzione |
|---|---|---|
| Media | `sameAs` LinkedIn diverso dall'URL che usa GitHub | Sceglierne uno (DA CONFERMARE) |
| Bassa | `Person.image` è `og.jpg`, un'immagine di copertina con testo | Facoltativo: un ritratto quadrato |

### Prestazioni (84, laboratorio)
- **Desktop**: 1,35 MB in 18 richieste, LCP 0,54 s (poster WebP), scena 3D pronta in circa 2,5 s
- **Telefono su Slow 4G**: primo contenuto e LCP misurato 1,2 s (testo dell'hero); il poster arriva a 2,7 s e la scena a circa 7,5 s

Le ottimizzazioni del 17 dicembre sono online:
- Poster in WebP
- Copertine caricate al primo scroll
- Doppio download di due GLB eliminato
- Chunk 3D più leggero di 45 KB

| Gravità | Problema | Correzione |
|---|---|---|
| Media | Su rete lenta i tre preload GLB (750 KB) si dividono la banda con poster e JavaScript | Esperimento in `fixes/03-mobile-preload.md` |
| Info | Nessun dato reale né Lighthouse | Chiave API Google e test PageSpeed su mobile |
| Bassa | Nessuna speculation rule | Facoltativo: prefetch delle pagine secondarie |

### Immagini (92)
Ogni immagine ha alt e dimensioni. I poster sono in WebP con fallback JPEG, le copertine in WebP 760×760. `og.jpg` (1200×630, 97 KB) mostra una versione precedente della scena, senza il PC: non conta per la SEO, ma conviene rifarla quando cambi la scena.

### Supplementari
- **Backlink**: non misurati (nessun dato Common Crawl o Bing). Osservato: nessuno dei tuoi profili né dei siti collegati punta al dominio.
- **SXO**: /servizi/ compete con directory e marketplace che mostrano prezzi, recensioni e portfolio clienti. Sono i tre segnali che mancano.
- **Mobile**: hero, CTA e menu sono visibili sopra la piega a 375 px. Screenshot in `screenshots/`.
