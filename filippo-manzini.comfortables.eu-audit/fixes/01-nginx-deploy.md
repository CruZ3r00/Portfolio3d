# 01 · Portare sul server la config nginx del repo

La config in `deploy/nginx/filippo-manzini.comfortables.eu.conf` ha già tutte le correzioni del 15 dicembre. Il server però usa ancora quella vecchia, perché fino al 18 dicembre `deploy/deploy.sh` aggiornava solo `dist/`. Ora lo script confronta anche la config nginx, mostra le differenze e la installa dopo un sì.

Stato live (18/12/2026):

| Verifica | Atteso | Live |
|---|---|---|
| `curl -sI /` → header `Server` | `nginx` | `nginx/1.24.0 (Ubuntu)` |
| `curl -s -o /dev/null -w '%{http_code}' /index.html` | `301` | `200` |
| `curl -s -o /dev/null -w '%{http_code}' /en/services/index.html` | `301` | `200` |
| URL inesistente | `404` con la pagina del sito (`404.html`) | `404` di default di nginx (162 B) |

## Sul server

```bash
cd /var/www/filippo-manzini && git pull --ff-only   # solo questa volta: lo script sul server è ancora quello vecchio
bash deploy/deploy.sh
```

Se il server non ha IPv6, rispondi no e copia la config a mano senza le due righe `listen [::]` (lo dice anche il commento in cima al file). Se `nginx -t` fallisce, lo script rimette da solo la config di prima.

## Verifica (dal tuo computer)

```bash
U=https://filippo-manzini.comfortables.eu
curl -sI $U/ | grep -i '^server'                                   # Server: nginx
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' $U/index.html            # 301 https://…/
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' $U/en/services/index.html  # 301 https://…/en/services/
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' $U/pagina-che-non-esiste  # 404 e più di 162 byte
curl -s -o /dev/null -w '%{http_code}\n' $U/404.html                   # 404 (la pagina diventa interna)
```
