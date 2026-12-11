@echo off
cd /d "%~dp0"
echo [1] start
echo [2] dir: %cd%
if not exist ace.1.4.14.js echo NG: ace.1.4.14.js not found
if     exist ace.1.4.14.js echo OK: ace.1.4.14.js found
echo [3] type start...
type ace.1.4.14.js > ace.vim.js
echo [4] 1/4 done
type keybinding-vim.js >> ace.vim.js
echo [5] 2/4 done
type mode-plain_text.js >> ace.vim.js
echo [6] 3/4 done
type vim.js >> ace.vim.js
echo [7] 4/4 done
echo build complete.
pause
