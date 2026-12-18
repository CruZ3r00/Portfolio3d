# Audit SEO: filippo-manzini.comfortables.eu

Data: 18 dicembre 2026, pomeriggio, dopo il deploy di `911d976` · Tipo: portfolio di uno sviluppatore freelance (brand personale, servizi a Milano) · **Punteggio: 85/100** (82 il mattino, 77 il 15 dicembre)

## In breve

Il deploy ha funzionato: redirect, 404 e FAQ sono online e si comportano come devono su tutte e 8 le pagine. Nel codice non resta nessun errore che blocchi Google.
Il problema principale è sempre lo stesso: **il sito non compare in nessuna ricerca**, nemmeno per il proprio indirizzo, e nessun profilo esterno ci porta. Si risolve con Search Console, GitHub e LinkedIn, non con altro codice.
Sui contenuti manca soprattutto una cifra: le FAQ spiegano da cosa dipende il prezzo, ma non danno un ordine di grandezza.

Tre ostacoli principali:
1. Indicizzazione non verificata e sito assente da 10 ricerche su 10
2. GitHub non linka il sito, usa un altro URL LinkedIn e dice "MSc", mentre il sito dice "in corso"
3. Servizi non dà cifre, e la frase "Il prezzo lo svelerò alla fine del post" contraddice la FAQ "concordiamo il preventivo prima di iniziare"

## Cosa è cambiato dal mattino

| Voce | Stato |
|---|---|
| 301 da `/index.html` e dalle copie inglesi | **Fatto**, verificato online |
| Pagina 404 del sito, con il personaggio, a qualsiasi indirizzo | **Fatto** (404 vera, `noindex`, italiano e inglese) |
| Versione di nginx nell'header | **Fatto**: ora solo `nginx` |
| FAQ in Servizi | **Fatto**: 9 domande per lingua, la pagina passa da 236 a 581 parole (EN da 277 a 684) |
| Entrambe le aziende nello schema | **Fatto** |
| GitHub e LinkedIn verso il sito | Non fatto (profilo GitHub invariato dal 13/12) |
| Search Console e Bing | Non verificabile da qui; nessun file di verifica nel sito |
| Prezzo e tempi | In parte: risposte sì, cifre no |
| Case study, un sito consegnato a un cliente | Non fatto |

## Copertura e limiti

| | |
|---|---|
| Pagine trovate dal crawl | 8 HTML, crawl completo, 0 errori |
| URL nella sitemap | 8, identica al crawl |
| Indirizzi provati a mano | 17 varianti, più ogni risorsa e link citati nelle pagine |
| Strumenti | render_page, crawl_site, sitemap_discovery, page_checks e content_quality (8 pagine), transport_check, agentic_check, agent_ux_check, keyword_discover, preload_check, Chrome con Playwright, curl, GitHub API, WebSearch |
| Non disponibili | Search Console, GA4, CrUX, PageSpeed Insights (quota gratuita senza chiave esaurita), DataForSEO, Bing Webmaster, Common Crawl |

Le prestazioni sono misure di laboratorio, non Core Web Vitals reali. Le ricerche le fa uno strumento con sede negli USA: Google Italia può dare risultati diversi. Le prove complete sono in `findings/evidence.md`.

## Punteggio per categoria

| Categoria | Peso | Punteggio | Prima | In una riga |
|---|---|---|---|---|
| SEO tecnica | 22% | 96 | 90 | Config nginx online, nessun indirizzo doppio, Googlebot vede tutte le pagine |
| Qualità dei contenuti | 23% | 72 | 66 | FAQ utili e autentiche; mancano cifre e prove |
| SEO on-page | 20% | 88 | 88 | Title tra 47 e 55 caratteri, description tra 142 e 155 |
| Dati strutturati | 10% | 92 | 90 | Grafo valido con entrambe le aziende; resta l'URL LinkedIn |
| Prestazioni | 10% | 84 | 84 | LCP entro 1,4 s anche su telefono lento; il poster della home arriva a 2,6 s |
| Pronto per la ricerca AI | 10% | 74 | 72 | Sito pronto, ma nessuna fonte esterna lo cita |
| Immagini | 5% | 92 | 92 | WebP con fallback, alt e dimensioni ovunque |
| **Totale** | | **84,9 → 85** | 82 | |

## Pagina per pagina

| Pagina | Stato | Da fare |
|---|---|---|
| `/` e `/en/` | Title, description, schema ProfilePage, LCP 1,05 s su telefono lento | Solo l'esperimento sul preload |
| `/servizi/` e `/en/services/` | 3 Service, 9 FAQ, la pagina più leggera (0,27 MB) | Togliere la frase sul prezzo nel post; aggiungere cifre, dominio, manutenzione |
| `/lavori/` e `/en/work/` | ItemList dei 6 progetti | Un sito consegnato a un cliente; pagine per Comfortables e Dental Comfortables |
| `/contatti/` e `/en/contact/` | ContactPage, tutti i canali funzionano | Niente. 42 parole bastano per una pagina di contatti |
| 404 | Risponde 404 a qualsiasi profondità, con link in due lingue | Niente |

## Lingua e Google

Il sito sposta chi arriva sulla lingua del proprio dispositivo. Se lo facesse anche con Googlebot, che usa l'inglese, le pagine italiane sparirebbero da Google. Ho provato online con l'identità di Googlebot, in inglese e senza WebGL: **resta sulla pagina richiesta 8 volte su 8** e legge titolo e testi. Le persone invece vengono portate alla loro lingua. È una simulazione: la conferma definitiva è "Controllo URL" in Search Console.

## Parole chiave e domande

Volumi, difficoltà e posizioni **non sono misurati**: senza Search Console o strumenti a pagamento restano vuoti. La difficoltà è stimata da chi occupa i primi risultati. "Assente" vuol dire non trovato nei risultati di WebSearch.

| Parola chiave | Intento | Difficoltà stimata | Opportunità | Pagina | Posizione | Azione |
|---|---|---|---|---|---|---|
| filippo manzini | Navigazionale | Bassa | Alta | / | Assente | Search Console, link da GitHub e LinkedIn |
| filippo manzini sviluppatore | Navigazionale | Bassa | Alta | / | Assente | Già in title e H1 |
| filippo manzini developer | Navigazionale | Bassa | Media | /en/ | Assente | Già in title e H1 |
| realizzazione siti web milano | Commerciale | Alta | Media | /servizi/ | Non verificata | Title già allineato; servono cifre e prove |
| sviluppatore siti web freelance milano | Commerciale | Media | Media | /servizi/ | Assente | Cifre e prove |
| sito vetrina milano | Commerciale | Alta | Media | /servizi/ | Assente | Cosa è incluso, un esempio |
| quanto costa un sito vetrina | Informativo | Alta | Media | /servizi/ | Assente | Una cifra nella FAQ che c'è già |
| sviluppo e-commerce milano | Commerciale | Alta | Bassa | /servizi/ | Non verificata | Un esempio con Stripe e gestionale |
| e-commerce collegato al gestionale | Commerciale | Media | Media | /servizi/ | Non verificata | FAQ online: aggiungere un esempio |
| sito web per ristorante | Commerciale | Media | **Alta** | /servizi/ | Assente | Sezione dedicata: hai l'esperienza Comfortables |
| sito web per studio dentistico | Commerciale | Media | **Alta** | /servizi/ | Assente | Sezione dedicata: Dental Comfortables |
| sito portfolio 3d | Commerciale | Bassa | **Alta** | /servizi/ | Assente | La home è la prova; nei risultati quasi solo gig Fiverr |
| three.js developer italy | Commerciale | Bassa | Media | /en/services/ | Non verificata | Nominare three.js e WebGL |
| realizzazione siti web mantova | Commerciale | Bassa | **Alta** | /servizi/ | Assente | Nominare la zona nell'ultima FAQ (DA CONFERMARE) |
| siti web san benedetto po | Commerciale | Bassa | **Alta** | /contatti/ | Assente | Nessun risultato locale: l'indirizzo è già nel title |
| sviluppatore full stack milano | Commerciale | Media | Media | /lavori/ | Assente | Case study |
| full-stack developer milan | Commerciale | Media | Media | /en/work/ | Assente | Case study |
| technical project lead milano | Navigazionale | Bassa | Bassa | /lavori/ | Non verificata | Nessuna |
| software comande ristorante tempo reale | Commerciale | Media | Bassa | /lavori/ | Non verificata | Case study Comfortables |

Domande di chi compra un sito (dedotte: il box "Le persone chiedono anche" non è leggibile da qui):

| Domanda | Risposta sul sito |
|---|---|
| Che tipo di sito mi serve? Cosa serve per cominciare? | Sì |
| Posso vederlo prima? Si collega al gestionale? Più lingue? 3D? | Sì |
| Quanto costa? Quanto tempo serve? | In parte: da cosa dipende, nessuna cifra |
| Dominio e hosting sono inclusi? Serve la manutenzione? | No |
| Meglio WordPress o su misura? | No |

## Concorrenti e lacune

Per le ricerche di categoria i risultati sono quasi solo **directory, marketplace e guide di hosting**: Semrush, Jooble, Fiverr, Twine, Hostinger, Bluehost.

| | Il tuo sito | Concorrenti |
|---|---|---|
| Presenza nei risultati | Assente | Presenti, spesso tramite directory |
| Prezzi | Nessuna cifra | [GOonNET, Milano](https://www.reteimprese.it/224160): vetrina da 1.500 €, aziendale o ristorante da 2.500 €, e-commerce da 4.500 € |
| Siti consegnati a clienti | Nessuno mostrato | Portfolio di siti per PMI |
| Profondità tecnica | Prodotti full-stack, Stripe, OIDC, tempo reale, 3D | Soprattutto WordPress e Wix |
| Esperienza del sito | Film 3D a scroll in due lingue | Template |

GOonNET è l'unico con prezzi che ho potuto verificare aprendo la pagina: non è una media di mercato.

Lacune, in ordine di priorità:
1. **Alta**: una cifra di partenza e una durata tipica nelle FAQ che ci sono già
2. **Alta**: almeno un sito consegnato a un cliente come prova
3. **Media**: dominio, hosting e cosa succede dopo la pubblicazione
4. **Media**: siti per ristoranti e studi dentistici, il tuo vantaggio reale
5. **Media**: pagine per i progetti principali
6. **Media**: zona di Mantova, dove non c'è quasi concorrenza

## Ricerca AI ed entità

- **Crawler**: `robots.txt` permette tutto, quindi anche GPTBot, ClaudeBot, PerplexityBot e Google-Extended.
- **llms.txt**: presente in italiano e in inglese, valido. Google Search lo ignora.
- **Agenti**: testi leggibili senza JavaScript, FAQ comprese. Accessibilità 100/100 su home, Servizi e Contatti.
- **Presenza (proxy WebSearch, 18/12/2026)**: 0 su 6 ricerche di verifica e 0 su 4 nuove ricerche di categoria. Elenco in `findings/evidence.md`.
- **Coerenza tra profili**:

| Profilo | Linka il sito | Problema |
|---|---|---|
| GitHub (CruZ3r00) | No | Website punta a `linkedin.com/in/filippo-manzini`, diverso dall'URL nello schema. Bio "MSc Informatica" contro "magistrale in corso". Company solo TECNEVA |
| LinkedIn | Non verificabile (serve login) | Due URL in circolazione |
| comfortables.eu | No | Non ti cita |

## Risultati per categoria

### SEO tecnica (96)

| Gravità | Problema | Correzione |
|---|---|---|
| Bassa | Nessuna CSP; HSTS senza `includeSubDomains` | Facoltativo: il dominio padre è di Comfortables, non toccarlo da qui |
| Info | Sitemap senza `lastmod` | Facoltativo, solo se accurato |

### Contenuti (72)

| Gravità | Problema | Correzione |
|---|---|---|
| **Alta** | Le FAQ su costo e tempi non danno cifre | `fixes/01-copy-and-offsite.md` §4b (DA CONFERMARE) |
| **Alta** | Vendi siti vetrina ed e-commerce, ma /lavori/ mostra solo SaaS e consulenza | Un esempio concreto per ogni servizio |
| Media | Due messaggi opposti sul prezzo nella stessa pagina | Togliere la frase in `src/Info.tsx`, righe 32 e 63 (§4a) |
| Media | Niente su dominio, hosting e manutenzione | Due FAQ in più (§4b, DA CONFERMARE) |
| Media | Nessuna pagina per progetto | Case study per Comfortables e Dental Comfortables |

### On-page (88)

| Gravità | Problema | Correzione |
|---|---|---|
| Bassa | La voce del menu verso la home si chiama "Il film" / "The film" | Facoltativo |
| Info | Le domande delle FAQ sono in `<summary>`, non in un titolo | Nessuna: si leggono comunque |

### Dati strutturati (92)
Grafo valido e collegato in entrambe le lingue. Le FAQ non hanno lo schema FAQPage, ed è giusto così: Google ha ritirato quei risultati il 7 maggio 2026.

| Gravità | Problema | Correzione |
|---|---|---|
| Media | `sameAs` LinkedIn diverso dall'URL che usa GitHub | Sceglierne uno (DA CONFERMARE) |
| Bassa | `Person.image` è `og.jpg`, un'immagine di copertina | Facoltativo: un ritratto quadrato |

### Prestazioni (84, laboratorio)

| Pagina | Desktop, LCP | Telefono lento, LCP | CLS massimo | Peso |
|---|---|---|---|---|
| `/` | 0,26 s | 1,05 s | 0,016 | 1,36 MB |
| `/servizi/` | 0,24 s | 1,40 s | 0,010 | 0,27 MB |
| `/lavori/` | 1,07 s | 1,40 s | 0,001 | 1,18 MB |
| `/contatti/` | 1,08 s | 1,36 s | 0,001 | 1,18 MB |

I limiti di Google sono 2,5 s per LCP e 0,1 per CLS.

| Gravità | Problema | Correzione |
|---|---|---|
| Media | Home su rete lenta: i tre modelli 3D (750 KB) rallentano poster (2,6 s) e React (3,5 s) | Esperimento in `fixes/02-mobile-preload.md` |
| Bassa | Home con CPU 4 volte più lenta: thread bloccato per 783 ms mentre si prepara la scena. Causa non analizzata | Guardarci solo se PageSpeed mobile la segnala |
| Bassa | Lavori e Contatti scaricano circa 0,9 MB in più di Servizi, quasi tutti per il personaggio, dopo il testo | Nessuna urgenza |
| Info | Nessun dato reale né Lighthouse | Chiave API Google e test PageSpeed su mobile |

### Immagini (92)

| Gravità | Problema | Correzione |
|---|---|---|
| Bassa | `og.jpg` è la stessa su tutte le pagine e mostra la scena senza il PC | Rifarla quando la scena è definitiva |

### Supplementari
- **Backlink**: non misurati. Osservato: nessuno dei tuoi profili linka il dominio.
- **Mobile**: 9 indirizzi a 320, 390, 768 e 1280 px, nessuno scorrimento orizzontale. Schermate in `screenshots/`.
