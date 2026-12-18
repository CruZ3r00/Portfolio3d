# Piano d'azione: filippo-manzini.comfortables.eu (18 dicembre 2026)

Ogni voce indica:
- priorità
- dove si interviene (Codice, Account esterni, Server)
- sforzo
- dipendenze
- come verificare
- cosa guardare per capire se funziona

Le correzioni al codice del piano del 15 dicembre sono fatte. Restano server, account esterni e contenuti.

## Interventi rapidi (giorni 1-7)

### 1. Search Console e Bing Webmaster Tools
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Sblocca**: tutte le misure successive (query, indicizzazione, Core Web Vitals reali)
- **Cosa fare**:
  - proprietà "Prefisso URL" e file di verifica in `public/`
  - invio della sitemap (8 URL)
  - richiesta di indicizzazione delle 8 pagine
  - su Bing: "Importa da GSC"
  - Se è già verificata via DNS, solo gli ultimi passi.
- **Verifica**: entro 2-4 settimane il report Pagine mostra 8 su 8 indicizzate. Se dopo 4 settimane qualche pagina resta "Rilevata, attualmente non indicizzata", il problema è la scarsa autorità (punto 2), non il codice.
- **Indicatore**: impressioni per la query "filippo manzini"

### 2. GitHub e LinkedIn verso il sito
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Dipende da**: scegliere l'URL LinkedIn giusto
- **Cosa fare** (`fixes/02-copy-and-offsite.md` §2-3):
  - GitHub: Website → sito; bio con "magistrale in corso"; Company con Tecneva e InvisionTech, come nello schema
  - LinkedIn: sito nelle Informazioni di contatto e in In primo piano
  - Un solo URL LinkedIn in `src/Navigation.tsx`, `public/llms.txt`, `public/en/llms.txt` e nello schema
- **Verifica**: `curl -s https://api.github.com/users/CruZ3r00 | grep blog` mostra l'URL del sito
- **Indicatore**: visite da github.com e linkedin.com nei referrer

### 3. Config nginx sul server
- **Priorità** Media · **Dove** Server · **Sforzo** Basso
- **Cosa fare**: `git pull --ff-only`, poi `bash deploy/deploy.sh` e un sì alla domanda su nginx (`fixes/01-nginx-deploy.md`)
- **Verifica**:
  - `/index.html` risponde 301
  - una URL inesistente risponde 404 con la pagina del sito (più di 162 byte)
  - l'header `Server` non mostra la versione
- **Indicatore**: nel report Pagine di Search Console nessuna "Pagina duplicata" per `/index.html`

### 4. Etichetta "Il film" nel menu
- **Priorità** Bassa · **Dove** Codice (`src/Navigation.tsx`) · **Sforzo** Basso
- **Cosa fare**: "Il mio percorso" / "My story" (oppure "Home")
- **Verifica**: `npx tsc -b` e `node --experimental-strip-types src/i18n.check.ts` passano; il link alla home si legge nel menu

## Investimenti strategici (settimane 2-8)

### 5. Pagina Servizi che risponde alle domande
- **Priorità** Alta · **Dove** Codice (`src/services.ts`, `src/Info.tsx`) · **Sforzo** Medio
- **Dipende da**: prezzi, tempi, cosa è incluso (DA CONFERMARE)
- **Cosa fare**:
  - Per ogni servizio: cosa è incluso, tempi, prezzo "a partire da", cosa succede dopo la pubblicazione, un esempio concreto. In italiano e in inglese.
  - La frase "Il prezzo lo svelerò alla fine del post" diventa un rimando al racconto su LinkedIn, non alla risposta.
- **Verifica**: entro 60 giorni la pagina riceve impressioni per query con "costo", "prezzo" o "quanto costa". Se non succede, la pagina non è ancora abbastanza autorevole e serve il punto 8.
- **Indicatore**: messaggi dalla pagina Contatti che citano un servizio o un prezzo

### 6. Preload dei modelli 3D su mobile (esperimento)
- **Priorità** Media · **Dove** Codice (`src/prerender.tsx`) · **Sforzo** Basso
- **Dipende da**: una chiave API di PageSpeed Insights per misurare prima e dopo
- **Cosa fare**: `media="(min-width: 768px)"` sui tre preload GLB (`fixes/03-mobile-preload.md`)
- **Verifica/falsifica**: LCP mobile di PageSpeed sotto 2,5 s. Se non migliora, o se su 4G veloce la scena arriva più di 0,5 s dopo, si toglie.
- **Indicatore**: LCP mobile nel report Core Web Vitals di Search Console, quando ci saranno dati

### 7. Sezioni verticali: ristoranti e studi dentistici
- **Priorità** Media · **Dove** Codice · **Sforzo** Medio
- **Dipende da**: punto 5
- **Cosa fare**: una sezione (o una pagina) per ciascuno, appoggiata all'esperienza di Comfortables e Dental Comfortables
- **Verifica**: impressioni per "sito web per ristorante" o "sito per studio dentistico"
- **Indicatore**: richieste da quei settori

### 8. Case study e prove
- **Priorità** Media · **Dove** Codice + Account esterni · **Sforzo** Alto
- **Cosa fare**:
  - Pagine `/lavori/comfortables/` e `/lavori/dental-comfortables/` (più le versioni `/en/work/…`), aggiunte alla sitemap
  - Un sito consegnato a un cliente
  - Google Business Profile come attività con area servita (se vuoi clienti locali)
  - Il credito su comfortables.eu, se possibile
- **Verifica**: le nuove URL sono indicizzate e hanno impressioni proprie
- **Indicatore**: domini che linkano il sito nel report Link di Search Console

### 9. Dominio proprio (da valutare)
- **Priorità** Bassa · **Dove** Server/DNS · **Sforzo** Medio
- **Cosa fare**: il sito vive su un sottodominio di comfortables.eu. Un dominio personale con 301 da quello attuale protegge il lavoro fatto. Meglio farlo prima che il sito accumuli link.
- **Verifica**: tutte le URL vecchie rispondono 301 verso le nuove, e Search Console ha il cambio di indirizzo registrato

## Controllo a 30 giorni: 17 gennaio 2027

1. Search Console, report Pagine: **8 su 8 indicizzate**
2. Ripetere le 6 ricerche di verifica:
   - "Filippo Manzini" sviluppatore full-stack Milano
   - filippo-manzini.comfortables.eu
   - Filippo Manzini full-stack developer Milan portfolio
   - sviluppatore freelance siti vetrina e-commerce Milano
   - realizzazione sito portfolio 3D sviluppatore web Milano
   - site:comfortables.eu Filippo Manzini

   Obiettivo: il sito compare almeno per le prime tre.
3. Schema Markup Validator su `/`, `/servizi/`, `/lavori/`, `/contatti/` e sulle versioni `/en/`: 0 errori
4. `curl -sI /index.html` risponde 301; una URL inesistente risponde 404 con la pagina personalizzata; l'header `Server` è solo `nginx`
5. `curl -s https://api.github.com/users/CruZ3r00` ha `blog` uguale all'URL del sito
6. PageSpeed mobile su `/` con chiave API: LCP sotto 2,5 s e INP sotto 200 ms
