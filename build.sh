#!/bin/sh
cd "$(dirname "$0")" || exit 1
echo "[1] start"
echo "[2] dir: $(pwd)"
if [ ! -f ace.1.4.14.js ]; then echo "NG: ace.1.4.14.js not found"; fi
if [ -f ace.1.4.14.js ]; then echo "OK: ace.1.4.14.js found"; fi
echo "[3] cat start..."
cat ace.1.4.14.js > ace.vim.js
echo "[4] 1/4 done"
cat keybinding-vim.js >> ace.vim.js
echo "[5] 2/4 done"
cat mode-plain_text.js >> ace.vim.js
echo "[6] 3/4 done"
cat vim.js >> ace.vim.js
echo "[7] 4/4 done"
echo "build complete."
