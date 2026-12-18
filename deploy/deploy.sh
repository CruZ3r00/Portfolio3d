#!/usr/bin/env bash
# Aggiorna il portfolio sul server: pull da GitHub, build accanto al sito online, scambio, config nginx.
# Uso, sul server:  bash /var/www/filippo-manzini/deploy/deploy.sh
# Fa già npm ci e npm run build: non servono comandi prima o dopo.
#
# Prima volta (una sola):
#   1. DNS: record A "filippo-manzini" su comfortables.eu verso l'IP del server (non serve con un wildcard *.comfortables.eu)
#   2. Node 20.19+ o 22.12+ (lo chiede Vite 8):  node -v
#   3. sudo mkdir -p /var/www/filippo-manzini && sudo chown "$USER": /var/www/filippo-manzini
#      git clone <url del repo> /var/www/filippo-manzini
#   4. bash /var/www/filippo-manzini/deploy/deploy.sh
#   5. sudo certbot certonly --nginx -d filippo-manzini.comfortables.eu --deploy-hook "systemctl reload nginx"
#   6. sudo cp /var/www/filippo-manzini/deploy/nginx/filippo-manzini.comfortables.eu.conf /etc/nginx/sites-available/
#      sudo ln -s /etc/nginx/sites-available/filippo-manzini.comfortables.eu.conf /etc/nginx/sites-enabled/
#      sudo nginx -t && sudo systemctl reload nginx
#
# Tornare alla versione prima:  cd /var/www/filippo-manzini && mv dist dist-bad && mv dist-prev dist
set -euo pipefail
cd "$(dirname "$0")/.."

# bash ha già aperto la versione vecchia di questo file: dopo il pull riparte da quella nuova
if [ "${1:-}" != pulled ]; then
  git pull --ff-only
  exec bash deploy/deploy.sh pulled
fi

npm ci --no-audit --no-fund
npm run build -- --outDir dist-next --emptyOutDir

# lo scambio sono due rename: il sito non resta mai senza file durante la build
rm -rf dist-prev
if [ -d dist ]; then mv dist dist-prev; fi
mv dist-next dist
echo "online: $(git log -1 --format='%h %s')"

# nginx: chi può pushare non deve poter cambiare il server, quindi la config nuova si installa solo dopo un sì
new=deploy/nginx/filippo-manzini.comfortables.eu.conf
live=/etc/nginx/sites-available/filippo-manzini.comfortables.eu.conf
if [ ! -e "$live" ]; then
  echo "nginx: config non ancora installata, vedi i passi 5 e 6 in cima a questo file"
elif ! diff -u "$live" "$new"; then
  answer=
  read -rp "nginx: installo la config del repo (righe + al posto delle righe -)? [s/N] " answer || true
  if [[ $answer != [sS]* ]]; then
    echo "nginx: lasciata com'era"
    exit
  fi
  sudo cp "$live" "$live.prev"
  sudo cp "$new" "$live"
  if sudo nginx -t; then
    sudo systemctl reload nginx
    echo "nginx: aggiornato, la config di prima è in $live.prev"
  else
    sudo cp "$live.prev" "$live"
    echo "nginx: la config nuova non passa il test, ho rimesso quella di prima" >&2
    exit 1
  fi
fi
