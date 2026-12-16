# Filippo Manzini · Portfolio

Avvia il sito con `npm run dev`. Per verificare la versione di produzione in italiano e inglese, esegui `npm run build` e poi `npm run preview`.

## Aggiornare le attività

- In [src/work.ts](src/work.ts), `items` raccoglie i lavori e le relative traduzioni. L'array `cards` stabilisce l'ordine del carosello e contiene i testi brevi. Una scheda con lo stesso `id` di un lavoro ne riutilizza nome, data e link.
- Per aggiungere una scheda, inserisci i testi in entrambe le lingue e salva l'immagine in `public/covers/<id>.webp`. Le illustrazioni 3D esistenti sono in [tools/covers.ts](tools/covers.ts). Puoi rigenerarle con `node tools/render-covers.mjs` se hai Chromium per Playwright. Il comando sovrascrive le copertine generate.
- In [src/world/direct.ts](src/world/direct.ts), `STATIONS` e `STOP_AT` definiscono le posizioni e le soste per ATM e InvisionTech. `ALBUM` regola le fasi della presa, del distacco e della riapertura.
- In [src/world/album.ts](src/world/album.ts), `READ_SECONDS` regola il tempo di lettura e `TURN_SECONDS` la durata del cambio di scheda.
- [paper.ts](src/world/paper.ts) calcola la piega sia per il foglio sia per la mano. [fold.ts](src/world/fold.ts) disegna il retro comune. Se cambi la struttura HTML delle schede, controlla anche [print.ts](src/world/print.ts), che trasferisce il fronte dalla pagina alla superficie 3D.

Puoi verificare contenuti, immagini e transizioni con `node src/world/album.check.ts`. Il comando `node tools/check-hands.mjs` controlla la presa sul modello 3D.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
