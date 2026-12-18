# 03 · Preload dei modelli 3D solo su schermi grandi (esperimento)

## Cosa succede oggi

`src/prerender.tsx` (riga 110) mette nell'HTML della home tre preload: `filippo.glb`, `controller.glb` e `pc.glb`, circa 750 KB compressi. Hanno `fetchpriority="low"`, ma nella misura qui sotto partono insieme al poster e al JavaScript e si dividono la banda con loro.

Misura sul sito live, telefono 412×823 con rete Slow 4G (1,6 Mbps, 150 ms) e CPU 4× più lenta:

| Risorsa | Peso | Arriva a |
|---|---|---|
| Testo dell'hero (primo contenuto) | | 1,2 s |
| `poster-mobile.webp` | 61 KB | 2,7 s |
| `preload-helper.js` (React) | 106 KB | 3,5 s |
| `filippo.glb` | 549 KB | 7,4 s |
| Scena 3D pronta | | circa 7,5 s |

Con la banda tutta per sé, il poster scaricherebbe in circa mezzo secondo.

## La modifica

```tsx
// src/prerender.tsx, riga 110-111
{!page && [AVATAR_URL, PAD_URL, PC_URL].map(url =>
  <link key={url} rel="preload" as="fetch" href={url} crossOrigin="anonymous" fetchPriority="low"
    media="(min-width: 768px)" />
)}
```

Sotto i 768 px i modelli partono comunque, appena arriva il chunk `World` (`useGLTF.preload` in `src/world/World.tsx`), cioè dopo poster e JavaScript.

## Perché è un esperimento

- Su un telefono con rete veloce la scena 3D potrebbe essere pronta un po' più tardi, perché i modelli partono dopo.
- Sulle reti lente invece poster e menu dovrebbero arrivare prima, con la scena pronta più o meno allo stesso momento: la banda è la stessa e i byte sono gli stessi.

## Verifica

1. PageSpeed Insights mobile su `/` prima e dopo, con una chiave API (senza chiave la quota gratuita è esaurita). Obiettivo: LCP sotto 2,5 s.
2. Se l'LCP non migliora o la scena su 4G veloce arriva più di 0,5 s dopo, togli `media`.
