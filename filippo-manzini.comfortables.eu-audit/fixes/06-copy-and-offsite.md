# Testi e profili esterni

## 1. Far scoprire il sito a Google e Bing (priorità alta)

1. **Google Search Console**: aggiungi una proprietà "Prefisso URL" `https://filippo-manzini.comfortables.eu/`. La proprietà "Dominio" chiederebbe un record DNS su `comfortables.eu`. Il metodo più semplice è il file HTML: mettilo in `public/` e fai il deploy.
2. Invia `https://filippo-manzini.comfortables.eu/sitemap.xml` in Sitemap.
3. In "Controllo URL" richiedi l'indicizzazione delle 4 pagine.
4. **Bing Webmaster Tools**: "Importa da Google Search Console". Così copri anche Bing, DuckDuckGo e le risposte di Copilot.

## 2. Profili che devono puntare al sito

| Dove | Oggi | Cambia in |
|---|---|---|
| GitHub, campo *Website* (`blog`) | `https://www.linkedin.com/in/filippo-manzini` | `https://filippo-manzini.comfortables.eu/` |
| GitHub, bio | "… MSc Informatica, ramo videogiochi." | "… Magistrale in Informatica in corso, indirizzo videogiochi." (il sito dice "in corso": le due fonti devono dire la stessa cosa) |
| GitHub, README del profilo (repo `CruZ3r00/CruZ3r00`) | non verificato | Una riga con il link al portfolio |
| LinkedIn, *Informazioni di contatto* → Sito web | non verificabile da qui | `https://filippo-manzini.comfortables.eu/` con etichetta "Portfolio" |
| LinkedIn, sezione *In primo piano* | non verificabile da qui | Link al portfolio |
| comfortables.eu, footer | nessun link al portfolio | Solo se è corretto per il prodotto: "Progettato e sviluppato da Filippo Manzini" con link |

**DA CONFERMARE**: quale URL LinkedIn è giusto. Lo schema del sito, `llms.txt` e `LINKEDIN` in `src/Navigation.tsx` usano `/in/filippo-manzini-b45519331/`. GitHub invece punta a `/in/filippo-manzini`. Tieni un solo URL e usalo ovunque.

## 3. Pagina Servizi: cosa aggiungere

Oggi la pagina ha 236 parole e risponde a "cosa fai", non a "quanto, quando, come". Per ogni servizio aggiungi un paragrafo con:

- **Cosa è incluso**: numero indicativo di pagine, testi, foto, modulo di contatto, SEO di base, analytics
- **Tempi tipici**: DA CONFERMARE
- **Da quanto parte il prezzo**: DA CONFERMARE. La pagina oggi rimanda il prezzo a un post LinkedIn. Una fascia "a partire da" risponde alla domanda più cercata ("quanto costa un sito vetrina").
- **Dopo la pubblicazione**: hosting, dominio a nome di chi, manutenzione, modifiche
- **Un esempio vero**:
  - Portfolio: questo sito (scena 3D, film a scroll, pagine prerenderizzate)
  - E-commerce e pagamenti: Comfortables (Stripe), se lo puoi citare
  - Sito vetrina: nessun esempio consegnato a un cliente risulta dal sito. DA CONFERMARE se ne esiste uno da mostrare.

Domande da trattare nel testo (non serve uno schema FAQ: Google non mostra più i rich result FAQ da maggio 2026):
- Quanto costa un sito vetrina?
- Quanto tempo serve?
- Il dominio e il codice sono miei?
- Serve la manutenzione?
- Meglio WordPress o un sito su misura?
- Si può collegare il negozio al gestionale delle scorte? (già trattato in parte nel testo E-commerce)

## 4. Ricerca locale (DA CONFERMARE se vuoi clienti locali)

- **Google Business Profile** come attività "a domicilio / area servita" (Milano e provincia di Mantova), con l'indirizzo nascosto. Per le ricerche "siti web Milano" Google mostra il pacchetto mappe prima dei risultati organici.
- La pagina Contatti cita San Benedetto Po: le ricerche "siti web Mantova" e "siti web San Benedetto Po" hanno molta meno concorrenza di Milano. Una frase in Servizi sulle zone servite ("Milano e provincia di Mantova") rende la pagina pertinente anche lì.

## 5. Contatti (29 parole)

Una o due frasi sopra i canali bastano, per esempio cosa scrivere nel primo messaggio e in quanto tempo rispondi (DA CONFERMARE).
