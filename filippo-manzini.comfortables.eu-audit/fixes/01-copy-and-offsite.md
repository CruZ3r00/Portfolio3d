# 01 · Profili esterni e testi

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

## 4. Pagina Servizi

Le nove FAQ sono online in italiano e in inglese e rispondono a quasi tutto. Restano due cose.

### 4a. La frase che rimanda il prezzo (pronta)

`/servizi/` dice due cose diverse: in "Metodo" il prezzo si scopre alla fine di un post su LinkedIn, nelle FAQ si concorda prima di iniziare. Basta togliere l'ultima frase. Il racconto su LinkedIn resta.

`src/Info.tsx`, riga 32:

```tsx
diary: (link: ReactNode) => <>Su {link} racconterò come nasce ogni progetto, dalle prime scelte al prodotto finito.</>,
```

`src/Info.tsx`, riga 63:

```tsx
diary: link => <>On {link} I will share how each project comes together, from the first choices to the finished product.</>,
```

### 4b. Le risposte che mancano (DA CONFERMARE)

In `src/services.ts`, array `questions`, in italiano e in inglese. I valori tra parentesi quadre li decidi tu:

```
Quanto costa un sito?            → aggiungere: "Un sito vetrina parte da [€ …], un portfolio da [€ …], un e-commerce da [€ …]."
Quanto tempo ci vuole?           → aggiungere: "Di solito servono [x] settimane da quando ho i materiali."
Dominio e hosting sono inclusi?  → [sì/no, a nome di chi, costo all'anno]
Cosa succede dopo la pubblicazione? → [correzioni incluse per quanto, manutenzione, chi aggiorna i testi]
```

Un riferimento per il prezzo: [GOonNET a Milano](https://www.reteimprese.it/224160) pubblica "sito vetrina da 1.500 euro, sito aziendale o per ristoranti da 2.500 euro, e-commerce da 4.500 euro". È un solo concorrente, non una media di mercato.

### 4c. Zona di Mantova (DA CONFERMARE)

L'ultima FAQ ("Lavori solo con clienti di Milano?") è il posto giusto per nominarla, se è vero che puoi incontrare clienti lì: "Lavoro da Milano e da San Benedetto Po, in provincia di Mantova, per clienti in tutta Italia…".
