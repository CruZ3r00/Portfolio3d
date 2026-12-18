# Piano d'azione: filippo-manzini.comfortables.eu (18 dicembre 2026, dopo il deploy)

Redirect, 404, FAQ e schema sono online e verificati. Restano gli account esterni, i contenuti e un esperimento.

## Interventi rapidi (giorni 1-7)

### 1. Search Console e Bing Webmaster Tools
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Perché**: il sito non compare nemmeno cercando il suo indirizzo. Finché non sai se Google lo ha indicizzato, ogni altra modifica è alla cieca.
- **Sblocca**: tutte le misure successive (query, indicizzazione, Core Web Vitals reali)
- **Cosa fare**: `fixes/01-copy-and-offsite.md` §1. Proprietà "Prefisso URL", file di verifica in `public/`, deploy, invio della sitemap, richiesta di indicizzazione per le 8 pagine. Poi "Importa da GSC" su Bing.
- **Verifica**: entro 2-4 settimane il report Pagine mostra 8 su 8. Se dopo 4 settimane una pagina resta "Rilevata, attualmente non indicizzata", il problema è la scarsa autorità (punto 2), non il codice.
- **Indicatore**: impressioni per la query "filippo manzini"

### 2. GitHub e LinkedIn verso il sito
- **Priorità** Alta · **Dove** Account esterni · **Sforzo** Basso
- **Perché**: sono le uniche fonti esterne che controlli, e oggi nessuna porta al sito
- **Dipende da**: scegliere l'URL LinkedIn giusto
- **Cosa fare**: `fixes/01-copy-and-offsite.md` §2-3
- **Verifica**: `curl -s https://api.github.com/users/CruZ3r00 | grep blog` mostra l'URL del sito
- **Indicatore**: visite da github.com e linkedin.com

### 3. Togliere la frase sul prezzo svelato nel post
- **Priorità** Media · **Dove** Codice (`src/Info.tsx`, righe 32 e 63) · **Sforzo** Basso
- **Perché**: nella stessa pagina la FAQ dice che il preventivo si concorda prima di iniziare
- **Cosa fare**: `fixes/01-copy-and-offsite.md` §4a, testo pronto in italiano e inglese
- **Verifica**: "svelerò" non compare più in `/servizi/`
- **Indicatore**: messaggi dalla pagina Contatti che chiedono un preventivo

## Investimenti strategici (settimane 2-8)

### 4. Cifra di partenza, durata, dominio e manutenzione nelle FAQ
- **Priorità** Alta · **Dove** Codice (`src/services.ts`) · **Sforzo** Basso
- **Dipende da**: le tue condizioni (DA CONFERMARE)
- **Cosa fare**: `fixes/01-copy-and-offsite.md` §4b. Due frasi in FAQ esistenti e due domande nuove.
- **Verifica**: entro 60 giorni la pagina ha impressioni per query con "costo", "prezzo" o "quanto costa". Se non succede, serve il punto 6.
- **Indicatore**: richieste che citano già un budget

### 5. Ristoranti, studi dentistici e zona di Mantova
- **Priorità** Media · **Dove** Codice · **Sforzo** Medio
- **Dipende da**: punto 4
- **Cosa fare**: una sezione (o una pagina) per ristoranti e una per studi dentistici, appoggiate a Comfortables e Dental Comfortables. Mantova in una frase dell'ultima FAQ, se puoi incontrare clienti lì.
- **Verifica**: impressioni per "sito web per ristorante", "sito per studio dentistico" o "siti web mantova"
- **Indicatore**: richieste da quei settori

### 6. Case study e prove
- **Priorità** Media · **Dove** Codice + Account esterni · **Sforzo** Alto
- **Cosa fare**: un sito consegnato a un cliente; pagine `/lavori/comfortables/` e `/lavori/dental-comfortables/` con le versioni inglesi, aggiunte alla sitemap
- **Verifica**: le nuove URL sono indicizzate e hanno impressioni proprie
- **Indicatore**: domini che linkano il sito nel report Link di Search Console

### 7. Preload dei modelli 3D su mobile (esperimento)
- **Priorità** Media · **Dove** Codice (`src/prerender.tsx`) · **Sforzo** Basso
- **Dipende da**: una chiave API di PageSpeed Insights per misurare prima e dopo
- **Cosa fare**: `fixes/02-mobile-preload.md`
- **Verifica**: il poster arriva prima di 1,5 s su Slow 4G. Se su 4G veloce la scena arriva più di 0,5 s dopo, si toglie.
- **Indicatore**: LCP mobile nel report Core Web Vitals, quando ci saranno dati

### 8. Dominio proprio (da valutare)
- **Priorità** Bassa · **Dove** Server/DNS · **Sforzo** Medio
- **Cosa fare**: il sito vive su un sottodominio di comfortables.eu. Un dominio personale con 301 da quello attuale conviene farlo prima che il sito accumuli link.
- **Verifica**: tutte le URL vecchie rispondono 301 e Search Console ha il cambio di indirizzo

## Controllo a 30 giorni: 17 gennaio 2027

1. Search Console, report Pagine: **8 su 8 indicizzate**
2. Ripetere le 6 ricerche di verifica (elenco in `findings/evidence.md`). Obiettivo: il sito compare almeno per le prime tre.
3. Schema Markup Validator sulle 8 pagine: 0 errori
4. `curl -s https://api.github.com/users/CruZ3r00` ha `blog` uguale all'URL del sito
5. PageSpeed mobile su `/` con chiave API: LCP sotto 2,5 s e INP sotto 200 ms
