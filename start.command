#!/bin/bash
# Dobbeltklik paa denne fil paa Mac (eller koer ./start.command i Terminal).
cd "$(dirname "$0")" || exit 1

fail() {
  echo "$1"
  read -r -n 1 -s -p "Tryk en tast for at lukke..."
  echo
  exit 1
}

command -v node >/dev/null 2>&1 || fail "Node.js mangler. Hent LTS-versionen fra https://nodejs.org, installer den og dobbeltklik paa start.command igen."

node scripts/update.mjs

if [ ! -d node_modules ]; then
  npm install || fail "npm install fejlede."
fi
if [ ! -d dist ]; then
  npm run build || fail "Bygningen fejlede."
fi

npm start
read -r -n 1 -s -p "QUIZ MASTERS er stoppet. Tryk en tast for at lukke..."
echo
