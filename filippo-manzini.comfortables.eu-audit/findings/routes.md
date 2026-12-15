# Route e varianti URL (controllo del 15/12/2026)

Il crawl (`raw/crawl-summary.json`) ha trovato **4 pagine HTML**, tutte 200, tutte nella sitemap. Crawl completo, nessun errore, nessun troncamento.
Sotto, ogni variante provata con `curl` sul sito live.

| URL | Stato | Note |
|---|---|---|
| `http://…/` | 301 → `https://…/` | Un solo salto, path conservato (nginx `return 301 https://$host$request_uri`) |
| `/` | 200 | Home, 12.760 B, canonical self |
| `/servizi` `/lavori` `/contatti` | 301 → versione con `/` finale | Corretto: redirect di directory di nginx |
| `/servizi/` `/lavori/` `/contatti/` | 200 | Canonical self su tutte |
| `/index.html` `/servizi/index.html` | **200 (duplicato)** | Stesso HTML della versione con `/`; il canonical lo copre, ma meglio un 301 |
| `/servizi/?utm_source=x` | 200 | Canonical senza query: ok |
| `/Servizi/` | 404 | Le URL distinguono maiuscole: ok, niente duplicati |
| `/pagina-che-non-esiste` | 404 (162 B) | Stato corretto, ma è la pagina di default di nginx, senza link al sito |
| `/robots.txt` | 200 | `Allow: /` + Sitemap |
| `/sitemap.xml` | 200 | 4 URL, identica a `public/sitemap.xml`, senza `lastmod` |
| `/llms.txt` | 200 | Presente e corretto |
| `/og.jpg` | 200 | 99,6 KB, 1200×630 |
| `/poster.jpg` / `/poster-mobile.jpg` | 200 | 139,6 KB / 126,1 KB (immagine LCP) |
| `/favicon.svg` | 200 | |
| `/favicon.ico` `/apple-touch-icon.png` `/site.webmanifest` | **404** | Alcuni browser e app li cercano comunque |
| `/.well-known/security.txt` | 404 | Facoltativo |
| `www.filippo-manzini.comfortables.eu` | Non risolve (DNS) | Normale per un sottodominio; il certificato copre solo l'host senza www |
| `/.git/HEAD` `/deploy/deploy.sh` `/src/main.tsx` `/package.json` `/scrollcraft/` `/dist/` | 404 | Nessun file sorgente esposto: nginx serve solo `dist/` |

## Pagine

| Route | Title (car.) | Description (car.) | H1 | Parole | JSON-LD |
|---|---|---|---|---|---|
| `/` | Filippo Manzini · Sviluppo siti web ed e-commerce a Milano (58) | 150 | Filippo Manzini | 305 | Person + WebSite + ProfilePage |
| `/servizi/` | Siti web a Milano, siti vetrina ed e-commerce \| Filippo Manzini (**63**) | 154 | Siti web su misura | 236 | + WebPage con 3 Service |
| `/lavori/` | Progetti software ed esperienze \| Filippo Manzini (49) | 155 | Lavori | 232 | + CollectionPage **senza mainEntity** |
| `/contatti/` | Contatti a Milano e San Benedetto Po \| Filippo Manzini (54) | 142 | Parliamo | **29** | + ContactPage |

Tutte e quattro: `lang="it"`, un solo H1, nessun salto di livello nei titoli, Open Graph e Twitter card completi, `robots: index, follow, max-image-preview:large`, nessun contenuto misto, immagini con `alt` e dimensioni.
