# 02 · Profili esterni e testi

Le voci con **DA CONFERMARE** contengono fatti che non posso verificare da qui: vanno decise da te prima di pubblicarle.

## 1. Search Console e Bing Webmaster Tools

Non c'è un file né un meta di verifica Google nel sito. Se la proprietà l'hai verificata via DNS sul dominio `comfortables.eu`, salta questo punto (**DA CONFERMARE**).

1. Search Console → Aggiungi proprietà → **Prefisso URL** `https://filippo-manzini.comfortables.eu/`
2. Verifica con il file HTML: mettilo in `public/` (finisce in `dist/` alla build), poi fai il deploy
3. Sitemap → invia `sitemap.xml` (8 URL, con le alternative IT/EN)
4. Controllo URL → richiedi l'indicizzazione di `/`, `/servizi/`, `/lavori/`, `/contatti/` e delle 4 pagine `/en/`
5. Bing Webmaster Tools → **Importa da Google Search Console**

## 2. GitHub (github.com/CruZ3r00)

Stato al 18/12/2026, letto dall'API pubblica:

| Campo | Ora | Proposta |
|---|---|---|
| Website | `https://www.linkedin.com/in/filippo-manzini` | `https://filippo-manzini.comfortables.eu/` |
| Bio | "… MSc Informatica, ramo videogiochi." | "Full Stack Developer & Technical Project Lead. Costruisco piattaforme end-to-end, dalla progettazione alla direzione tecnica. Magistrale in Informatica in corso." |
| Company | `TECNEVA S.r.l.` | `Tecneva · InvisionTech` (confermato il 18/12: lavori per entrambe, e lo schema ora le elenca tutte e due) |

Il link a LinkedIn non si perde: GitHub ha i campi "Social accounts" sotto il Website.

## 3. Un solo URL LinkedIn

- Sul sito (schema `sameAs`, `src/Navigation.tsx`, `public/llms.txt`, `public/en/llms.txt`): `/in/filippo-manzini-b45519331/`
- Su GitHub: `/in/filippo-manzini`

**DA CONFERMARE** qual è quello giusto. Se `/in/filippo-manzini` è l'URL personalizzato dello stesso profilo, usa quello ovunque. Dopo il cambio: `grep -rn "linkedin.com/in" src public`.

Su LinkedIn: metti il sito nelle Informazioni di contatto e nella sezione In primo piano.

## 4. Pagina Servizi: rispondere sul sito, non nel post

Oggi `/servizi/` chiude con: "Su LinkedIn racconterò come nasce ogni progetto, dalle prime scelte al prodotto finito. Il prezzo lo svelerò alla fine del post."

Chi arriva da Google per "quanto costa un sito vetrina" cerca la risposta in quella pagina. La frase lo manda altrove senza dargliela. Il post su LinkedIn va benissimo come racconto, ma il prezzo (anche solo "a partire da") e i tempi devono stare anche qui.

Struttura da aggiungere sotto ciascun servizio in `src/services.ts`, in italiano e in inglese. I valori tra parentesi quadre sono tutti **DA CONFERMARE**:

```
Sito vetrina
Incluso: [numero di pagine, testi, modulo contatti, …].
Tempi: [x] settimane dal materiale pronto.
Prezzo: da [€ …].
Dopo la pubblicazione: [hosting e dominio a nome tuo? manutenzione?]

Portfolio
Incluso: [ … ]. Tempi: [ … ]. Prezzo: da [€ … ]. Esempio: questo sito (link "Esplora il mio portfolio 3D", già presente).

E-commerce
Incluso: [catalogo, carrello, Stripe, collegamento al gestionale]. Tempi: [ … ]. Prezzo: da [€ … ].
```

## 5. Etichetta del menu "Il film"

`src/Navigation.tsx`, riga 10 e 15: la voce che porta alla home si chiama "Il film" / "The film". Per Google e per chi usa uno screen reader non dice che è la home.

Proposta: `''`: **'Il mio percorso'** / **'My story'** (oppure "Home"). Il racconto a scroll resta lo stesso.

## 6. comfortables.eu

**DA CONFERMARE**: se puoi, un credito nel footer di comfortables.eu ("Sviluppato da Filippo Manzini" con link al sito). È il link in entrata più rilevante che hai a disposizione.
