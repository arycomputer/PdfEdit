#!/bin/bash
cd "$(dirname "$0")"
PORTA=8765

# Fecha instância anterior na mesma porta se houver
lsof -ti:$PORTA | xargs kill -9 2>/dev/null

# Abre o navegador padrão no macOS após 1 segundo
(sleep 1 && open "http://localhost:$PORTA") &

# Inicia servidor local nativo do macOS (zero erro de CORS) chmod +x "Abrir Suite PDF.command"
python3 -m http.server $PORTA
