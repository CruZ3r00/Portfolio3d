# Fix kit: filippo-manzini.comfortables.eu

Lo schema JSON-LD, i title e le meta description non si scrivono a mano nell'HTML: li genera `src/prerender.tsx` a ogni build.
Per questo i file `.jsonld` qui mostrano il **risultato** da ottenere, e sotto c'è la modifica da fare al codice.

| File | Cosa | Dove va | Pronto |
|---|---|---|---|
| `01-person-schema.jsonld` | Person con `telephone` aggiunto | `src/prerender.tsx`, oggetto `person` | Sì, salvo l'URL LinkedIn (vedi DA CONFERMARE) |
| `02-lavori-itemlist.jsonld` | `ItemList` dei 6 progetti, testi presi da `src/work.ts` | `src/prerender.tsx`, `mainEntity` della pagina `lavori` | Sì |
| `03-nginx-snippet.conf` | `server_tokens off`, 301 da `/index.html`, pagina 404 | `deploy/nginx/…conf` + copia sul server | Sì |
| `04-404.html` | Pagina 404 con link al sito | `public/404.html` | Sì |
| `05-titles-and-descriptions.csv` | Title di `/servizi/` da 63 a 49 caratteri | `src/prerender.tsx`, `pages.servizi.title` | Sì |
| `06-copy-and-offsite.md` | Search Console, profili, testi Servizi, ricerca locale | Account esterni + `src/services.ts` | No: contiene voci DA CONFERMARE |

## Modifiche a `src/prerender.tsx`

```ts
import { work } from './work'

const person = {
  // … campi esistenti …
  telephone: '+39 345 790 3167',
}

// nel @graph, al posto della riga mainEntity attuale:
mainEntity: page === 'servizi' ? serviceList
  : page === 'lavori' ? {
      '@type': 'ItemList',
      itemListElement: work.map((w, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'CreativeWork', name: w.name, description: w.text, ...(w.url ? { url: w.url } : {}) },
      })),
    }
  : author,
```

E in `pages.servizi`: `title: 'Realizzazione siti web a Milano | Filippo Manzini'`.

## Verifica dopo il deploy

```powershell
curl.exe -sI https://filippo-manzini.comfortables.eu/index.html
```
Deve rispondere `301` con `Location: https://filippo-manzini.comfortables.eu/`.

```powershell
curl.exe -s -o NUL -w "%{http_code} %{size_download}" https://filippo-manzini.comfortables.eu/non-esiste
```
Deve rispondere `404` e più di 162 byte (la nuova pagina).

Poi incolla `https://filippo-manzini.comfortables.eu/lavori/` nel [Rich Results Test](https://search.google.com/test/rich-results) e nel [Schema Markup Validator](https://validator.schema.org/): zero errori.

## DA CONFERMARE

- URL LinkedIn corretto: `/in/filippo-manzini-b45519331/` (sito) oppure `/in/filippo-manzini` (GitHub)
- Fascia di prezzo "a partire da" e tempi tipici per sito vetrina, portfolio ed e-commerce
- Un sito vetrina consegnato a un cliente da mostrare come esempio
- Se Comfortables può essere citato come esempio di e-commerce e pagamenti, e se il suo footer può linkare il portfolio
- Se vuoi clienti locali (Google Business Profile, zona Mantova)
- Tempo di risposta da scrivere nella pagina Contatti
