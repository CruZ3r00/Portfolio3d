# Fix kit: filippo-manzini.comfortables.eu (18 dicembre 2026)

Le correzioni al codice del 15 dicembre sono già online: schema con ItemList e telefono, title di Servizi, versione inglese con hreflang, favicon, poster WebP. Restano tre cose fuori dal codice e un esperimento.

| File | Cosa | Dove | Pronto |
|---|---|---|---|
| `01-nginx-deploy.md` | Installare la config nginx del repo con `deploy/deploy.sh` (301 da `/index.html`, 404 personalizzata, `server_tokens off`) | Server | Sì |
| `02-copy-and-offsite.md` | Search Console, GitHub, URL LinkedIn, risposte su prezzo e tempi in Servizi, etichetta del menu | Account esterni + `src/services.ts`, `src/Navigation.tsx` | No: contiene voci DA CONFERMARE |
| `03-mobile-preload.md` | Preload dei modelli 3D solo su schermi da 768 px in su | `src/prerender.tsx` | Sì, da misurare prima e dopo |

## Ordine consigliato

1. `01-nginx-deploy.md`: cinque minuti sul server, nessun rischio per i contenuti
2. Search Console e GitHub (`02`, punti 1-3): sbloccano tutto il resto
3. Servizi (`02`, punto 4): quando hai deciso prezzi e tempi
4. `03-mobile-preload.md`: solo con una chiave PageSpeed per misurare

## Verifica dopo il deploy

```bash
U=https://filippo-manzini.comfortables.eu
curl -sI $U/ | grep -i '^server'                                    # nginx, senza versione
curl -s -o /dev/null -w '%{http_code}\n' $U/index.html              # 301
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' $U/xyz    # 404 e più di 162 byte
curl -s https://api.github.com/users/CruZ3r00 | grep '"blog"'       # l'URL del sito
```

## DA CONFERMARE

- Se Search Console è già verificata (per esempio via DNS su `comfortables.eu`)
- Quale URL LinkedIn è quello giusto: `/in/filippo-manzini-b45519331/` o `/in/filippo-manzini`
- Prezzo "a partire da", tempi e cosa è incluso per sito vetrina, portfolio ed e-commerce
- Cosa succede dopo la pubblicazione (dominio e hosting a nome del cliente, manutenzione)
- Se comfortables.eu può citarti con un link
