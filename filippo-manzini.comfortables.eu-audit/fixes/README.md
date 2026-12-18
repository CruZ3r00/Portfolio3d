# Fix kit: filippo-manzini.comfortables.eu (18 dicembre 2026, dopo il deploy)

La config nginx è sul server e verificata: 301 da `/index.html`, 404 con il personaggio, header `Server` senza versione. Il vecchio `01-nginx-deploy.md` non serve più (resta in git, commit `911d976`).

| File | Cosa | Dove | Pronto |
|---|---|---|---|
| `01-copy-and-offsite.md` | Search Console, GitHub, URL LinkedIn, prezzo e condizioni in Servizi | Account esterni + `src/Info.tsx`, `src/services.ts` | In parte: i punti 1, 2 e 4a sì, il resto contiene voci DA CONFERMARE |
| `02-mobile-preload.md` | Preload dei modelli 3D solo su schermi da 768 px in su | `src/prerender.tsx` | Sì, da misurare prima e dopo |

## Ordine consigliato

1. Search Console e GitHub (`01`, punti 1-3): sbloccano tutto il resto
2. La frase sul prezzo (`01`, punto 4a): una riga per lingua
3. Le quattro risposte che mancano nelle FAQ (`01`, punto 4b): quando hai deciso le condizioni
4. `02-mobile-preload.md`: solo con una chiave PageSpeed per misurare

## DA CONFERMARE

- Se Search Console è già verificata (per esempio via DNS su `comfortables.eu`)
- Quale URL LinkedIn è quello giusto: `/in/filippo-manzini-b45519331/` o `/in/filippo-manzini`
- Prezzo "a partire da", tempi e cosa è incluso per sito vetrina, portfolio ed e-commerce
- Dominio, hosting, manutenzione e pagamenti
- Se lavori anche di persona nella zona di Mantova
