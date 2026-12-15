# Piano d'azione: filippo-manzini.comfortables.eu

Ogni voce indica priorità, dove si interviene (Codice, Account esterni, Server), sforzo, dipendenze, come verificare e cosa guardare per capire se funziona.

## Interventi rapidi (giorni 1-7)

### 1. Search Console e Bing Webmaster Tools
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Sblocca**: tutte le misure successive (query, indicizzazione, Core Web Vitals reali)
- **Cosa fare**: proprietà "Prefisso URL", file di verifica in `public/`, invio della sitemap, richiesta di indicizzazione delle 4 URL. Su Bing: "Importa da GSC".
- **Verifica**: entro 2-4 settimane il report Pagine mostra 4 su 4 indicizzate. Se dopo 4 settimane qualche pagina resta "Rilevata, attualmente non indicizzata", il problema è la scarsa autorità (punto 2), non il codice.
- **Indicatore**: impressioni per la query "filippo manzini"

### 2. Profili che puntano al sito
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Dipende da**: scegliere l'URL LinkedIn giusto
- **Cosa fare**:
  - GitHub: campo Website → sito, e bio allineata a "magistrale in corso"
  - LinkedIn: sito web nelle informazioni di contatto e nella sezione In primo piano
  - Un solo URL LinkedIn in `src/Navigation.tsx`, `public/llms.txt` e nello schema
- **Verifica**: `curl https://api.github.com/users/CruZ3r00` mostra `blog` uguale all'URL del sito
- **Indicatore**: visite da github.com e linkedin.com nei referrer

### 3. Schema e title
- **Priorità** Media · **Dove** Codice (`src/prerender.tsx`) · **Sforzo** Basso
- **Cosa fare**:
  - ItemList su /lavori/
  - `telephone` sulla Person
  - Title di Servizi a 49 caratteri
- **Verifica**: Schema Markup Validator su /lavori/ mostra 6 ListItem e 0 errori; `npm run build` passa
- **Indicatore**: CTR di /servizi/ in Search Console dopo 4 settimane

### 4. nginx e 404
- **Priorità** Bassa · **Dove** Server + Codice (`public/404.html`) · **Sforzo** Basso
- **Cosa fare**: lo snippet di `fixes/03-nginx-snippet.conf`, il file `fixes/04-404.html`, e `favicon.ico` + `apple-touch-icon.png`
- **Verifica**:
  - `/index.html` risponde 301
  - Una URL inesistente risponde 404 con più di 162 byte
  - `/favicon.ico` risponde 200
- **Indicatore**: nessun 404 per `/favicon.ico` nel log di nginx

## Investimenti strategici (settimane 2-8)

### 5. Pagina Servizi che risponde alle domande
- **Priorità** Alta · **Dove** Codice (`src/services.ts`, `src/Info.tsx`) · **Sforzo** Medio
- **Dipende da**: prezzi, tempi ed esempi (DA CONFERMARE)
- **Cosa fare**: per ogni servizio, cosa è incluso, tempi, prezzo "a partire da", cosa succede dopo la pubblicazione, un esempio concreto. Una frase sulle zone servite (Milano e provincia di Mantova).
- **Verifica**: entro 60 giorni la pagina riceve impressioni per query con "costo", "prezzo" o "quanto costa". Se non succede, la pagina non è ancora abbastanza autorevole e serve il punto 7.
- **Indicatore**: messaggi dalla pagina Contatti che citano un servizio

### 6. Sezioni verticali: ristoranti e studi dentistici
- **Priorità** Media · **Dove** Codice · **Sforzo** Medio
- **Dipende da**: punto 5
- **Cosa fare**: una sezione (o una pagina) per ciascuno, appoggiata all'esperienza di Comfortables e Dental Comfortables
- **Verifica**: impressioni per "sito web per ristorante" o "sito per studio dentistico"
- **Indicatore**: richieste da quei settori

### 7. Case study e prove
- **Priorità** Media · **Dove** Codice + Account esterni · **Sforzo** Alto
- **Cosa fare**:
  - Pagine `/lavori/comfortables/` e `/lavori/dental-comfortables/`, aggiunte alla sitemap
  - Un sito consegnato a un cliente
  - Google Business Profile come attività con area servita (se vuoi clienti locali)
  - Il credito su comfortables.eu, se possibile
- **Verifica**: le nuove URL sono indicizzate e hanno impressioni proprie
- **Indicatore**: domini che linkano il sito nel report Link di Search Console

### 8. Dominio proprio (da valutare)
- **Priorità** Bassa · **Dove** Server/DNS · **Sforzo** Medio
- **Cosa fare**: il sito vive su un sottodominio di comfortables.eu. Se un giorno il dominio non fosse più tuo da usare, perderesti URL e storico. Un dominio personale con 301 da quello attuale protegge il lavoro fatto. Meglio farlo prima che il sito accumuli link.
- **Verifica**: tutte le URL vecchie rispondono 301 verso le nuove, e Search Console ha il cambio di indirizzo registrato

## Controllo a 30 giorni: 14 gennaio 2027

1. Search Console, report Pagine: **4 su 4 indicizzate**
2. Ripetere le 6 ricerche di verifica:
   - "Filippo Manzini" sviluppatore full-stack Milano
   - filippo-manzini.comfortables.eu
   - sviluppatore freelance siti vetrina e-commerce Milano
   - realizzazione sito portfolio 3D sviluppatore web Milano
   - realizzazione siti web Milano freelance
   - quanto costa un sito vetrina 2026

   Obiettivo: il sito compare almeno per le prime due.
3. Schema Markup Validator su `/`, `/servizi/`, `/lavori/`, `/contatti/`: 0 errori
4. `curl -sI /index.html` risponde 301; una URL inesistente risponde 404 con la pagina personalizzata
5. PageSpeed mobile su `/` con chiave API: LCP sotto 2,5 s e INP sotto 200 ms (se peggio, guardare prima il peso del modello 3D)
