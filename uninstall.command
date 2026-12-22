#!/bin/bash
cd "$(dirname "$0")" || exit 1
APP="$(pwd)"
DATA="$HOME/Library/Application Support/QUIZ MASTERS"
clear
echo ""
echo "  Afinstallerer QUIZ MASTERS"
echo ""
echo "  Dette sletter programmet OG ALLE data:"
echo "    - spoergsmaal, sange, indstillinger og gemte spil ($DATA)"
echo "    - programmappen ($APP)"
echo ""
read -r -p "  Skriv JA for at fortsaette: " SVAR
if [ "$SVAR" != "JA" ]; then
  echo "  Afbrudt."
  read -r -p "  Tryk Enter for at lukke..." _
  exit 0
fi
rm -rf "$DATA"
cd "$HOME" || exit 1
echo "  QUIZ MASTERS er fjernet."
rm -rf "$APP"
