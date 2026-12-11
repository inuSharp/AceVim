(function(global) {
  var COLOR_THEMES = {
    light: {
      background: "#ffffff",
      scroller:   "#e8f4fd",
      color:      "#222222",
      activeLine: "rgba(0,0,0,0.06)",
      cursor:     "#000000",
      statusBar:  { background: "#f0f0f0", color: "#888" },
    },
    dark: {
      background:   "#1e1e1e",
      scroller:     "#161616",
      color:        "#d4d4d4",
      activeLine:   "#2a2d2e",
      activeBorder: "rgba(255,255,255,0.5)",
      cursor:       "#aeafad",
      cursorNormal: "#ffffff",
      selection:    "#c8dff0",
      statusBar:    { background: "#252526", color: "#aaa" },
    },
    solarized: {
      background: "#fdf6e3",
      scroller:   "#eee8d5",
      color:      "#657b83",
      activeLine: "#eee8d5",
      cursor:     "#657b83",
      statusBar:  { background: "#eee8d5", color: "#93a1a1" },
    },
    monokai: {
      background: "#272822",
      scroller:   "#1e1f1c",
      color:      "#f8f8f2",
      activeLine: "#3e3d32",
      cursor:     "#f8f8f0",
      statusBar:  { background: "#3e3d32", color: "#75715e" },
    },
  };

  function resolveTheme(opt) {
    if (!opt) return COLOR_THEMES.light;
    if (typeof opt === "string") return COLOR_THEMES[opt] || COLOR_THEMES.light;
    // カスタムオブジェクト: light をベースにマージ
    return Object.assign({}, COLOR_THEMES.light, opt,
      opt.statusBar ? { statusBar: Object.assign({}, COLOR_THEMES.light.statusBar, opt.statusBar) } : {});
  }

  // vim.js と同じディレクトリの ace を動的ロード
  const _aceSrc = (function() {
    const s = document.currentScript;
    return s ? s.src.replace(/[^/\\]+$/, "") + "ace.1.4.14.js" : "ace.1.4.14.js";
  })();

  const _queue = [];
  let _aceReady = (typeof ace !== "undefined");
  let _writeRegistered = false; // :w の defineEx はグローバルに1度だけ登録する

  if (!_aceReady) {
    const script = document.createElement("script");
    script.src = _aceSrc;
    script.onload = function() {
      _aceReady = true;
      _queue.splice(0).forEach(function(item) {
        _vimify(item.id, item.opts);
      });
    };
    document.head.appendChild(script);
  }

  function vimify(textareaId, options) {
    if (!_aceReady) {
      _queue.push({ id: textareaId, opts: options });
      return null;
    }
    return _vimify(textareaId, options);
  }

  function _vimify(textareaId, options) {
    const textarea = document.getElementById(textareaId);
    if (!textarea) {
      console.error("vimify: #" + textareaId + " が見つかりません");
      return null;
    }

    options = options || {};

    const width  = options.width  || textarea.offsetWidth  || 600;
    const height = options.height || textarea.offsetHeight || 300;

    let savedContent = textarea.value;

    // ラッパー
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:inline-block;width:" + width + "px;";

    // Ace 用 div
    const editorDiv = document.createElement("div");
    editorDiv.id = "ace-div-" + textareaId;
    editorDiv.style.cssText =
      "width:100%;height:" + height + "px;border:1px solid #ccc;position:relative;";

    // ステータスバー（変更インジケータ + 行番号）
    const statusBar = document.createElement("div");
    statusBar.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;color:#888;padding:2px 4px;";

    const changedIndicator = document.createElement("span");
    changedIndicator.textContent = "[変更]";
    changedIndicator.style.visibility = "hidden";

    const lineIndicator = document.createElement("span");
    lineIndicator.textContent = "1";

    statusBar.appendChild(changedIndicator);
    statusBar.appendChild(lineIndicator);

    wrap.appendChild(editorDiv);
    wrap.appendChild(statusBar);

    // textarea を非表示にしてラッパーを直後に挿入
    textarea.style.display = "none";
    textarea.parentNode.insertBefore(wrap, textarea.nextSibling);

    // Ace 初期化
    ace.config.set("basePath", options.basePath || ".");
    const editor = ace.edit(editorDiv);
    editor.setTheme(options.theme || "ace/theme/textmate");
    editor.session.setMode(options.mode || "ace/mode/plain_text");
    editor.renderer.setShowGutter(false);
    editor.setShowPrintMargin(false);
    // インデントガイド（インデント位置に表示される縦線）を無効化。
    // プログラミング用途ではないため邪魔になるので非表示にする。
    editor.setOption("displayIndentGuides", false);
    editor.setOption("fontFamily", options.fontFamily || "'Menlo', 'Monaco', Consolas, 'Lucida Console', 'DejaVu Sans Mono', 'Liberation Mono', 'Noto Mono', 'MS Gothic', monospace");
    editor.setKeyboardHandler("ace/keyboard/vim");
    editor.setValue(textarea.value, -1);
    editor.focus();

    // カラーテーマ適用
    const theme = resolveTheme(options.colorTheme);
    (function applyTheme(t) {
      const scroller = editorDiv.querySelector(".ace_scroller");
      const content  = editorDiv.querySelector(".ace_content");
      if (scroller) scroller.style.backgroundColor = t.scroller;
      if (content)  content.style.backgroundColor  = t.background;
      // テキスト色・アクティブ行は ACE が動的に DOM を書き換えるため CSS で注入
      const styleId = "vim-theme-" + textareaId;
      if (!document.getElementById(styleId)) {
        const s = document.createElement("style");
        s.id = styleId;
        s.textContent =
          "#" + editorDiv.id + " .ace_text-layer { color: " + t.color + " !important; }" +
          "#" + editorDiv.id + " .ace_cursor      { border-left-color: " + t.cursor + " !important; }" +
          "#" + editorDiv.id + " .ace_active-line  { background: " + t.activeLine + " !important;" +
            (t.activeBorder ? " box-shadow: inset 0 1px 0 0 " + t.activeBorder + ", inset 0 -1px 0 0 " + t.activeBorder + ";" : "") +
          " }" +
          "#" + editorDiv.id + " .ace_text-input   { color: " + t.color + " !important; background: " + t.background + " !important; }" +
          (t.selection
            ? "#" + editorDiv.id + " .ace_selection { background: " + t.selection + " !important; }" +
              "#" + editorDiv.id + " .ace_layer.ace_text-layer { mix-blend-mode: difference; }"
            : "") +
          "#" + editorDiv.id + " input { color: #000000 !important; }" +
          (t.cursorNormal
            ? "#" + editorDiv.id + ":not(.vim-insert):not(.vim-replace) .ace_cursor { background-color: " + t.cursorNormal + " !important; border-left-color: " + t.cursorNormal + " !important; }"
            : "");
        document.head.appendChild(s);
      }
      statusBar.style.color      = (t.statusBar && t.statusBar.color)      || "#888";
      statusBar.style.backgroundColor = (t.statusBar && t.statusBar.background) || "#f0f0f0";
    })(theme);

    function updateChangedIndicator() {
      changedIndicator.style.visibility =
        editor.getValue() !== savedContent ? "visible" : "hidden";
    }

    // textarea へ双方向同期 + 変更インジケータ更新
    editor.session.on("change", function() {
      textarea.value = editor.getValue();
      updateChangedIndicator();
    });

    // 行インジケータ更新
    editor.session.selection.on("changeCursor", function() {
      lineIndicator.textContent = editor.getCursorPosition().row + 1;
    });

    // :w コマンド
    // defineEx はグローバル登録のため複数エディタで上書きが起きる。
    // cm.ace で実際にアクティブなエディタを特定し、各エディタの
    // _vimSave を呼ぶことで正しいクロージャ（savedContent 等）を参照する。
    editor._vimSave = function() {
      savedContent = editor.getValue();
      updateChangedIndicator();
      if (typeof options.onSave === "function") {
        options.onSave(editor.getValue());
      }
    };

    if (!_writeRegistered) {
      _writeRegistered = true;
      ace.config.loadModule("ace/keyboard/vim", function(module) {
        const Vim = module.CodeMirror.Vim;
        Vim.defineEx("write", "w", function(cm) {
          const aceEditor = cm.ace;
          if (aceEditor && typeof aceEditor._vimSave === "function") {
            aceEditor._vimSave();
          }
        });
      });
    }

    // クリップボード統合
    (function() {
      let lastYTime = 0;
      let lastDTime = 0;
      let lastDLine = "";
      let lastSTime = 0;
      let _register = "";
      let inVimSearchMode = false;
      let starSearchActive = false;
      let starWord = "";
      let starRange = null;

      // * 検索および n / N の共通処理。
      // editor.find はマッチを選択状態にする（→ vim が VISUAL に入る）ため、
      // 検索後に選択を解除してカーソルだけをマッチ先頭へ移動させ NORMAL を保つ。
      function starSearch(backwards) {
        if (!starWord) return;
        const cursor = editor.getCursorPosition();
        const opts = {
          needle: starWord,
          backwards: backwards,
          wrap: true,
          caseSensitive: true,
          wholeWord: true,
          regExp: false,
          skipCurrent: true
        };
        // カーソルが直前のマッチ先頭にあるときは、その範囲を start に渡して
        // skipCurrent を効かせ、確実に次（前）のマッチへ進める。
        if (starRange &&
            cursor.row === starRange.start.row &&
            cursor.column === starRange.start.column) {
          opts.start = starRange;
        }
        const found = editor.find(starWord, opts);
        if (found) {
          starRange = found;
          editor.moveCursorToPosition(found.start);
          editor.clearSelection();
        }
      }

      function getVimStatus() {
        const handler = editor.keyBinding.getKeyboardHandler();
        return (handler && typeof handler.getStatusText === "function")
          ? (handler.getStatusText(editor) || "")
          : "";
      }

      function isNormalMode() {
        return !getVimStatus().match(/INSERT|VISUAL|REPLACE/);
      }

      function isInsertMode() {
        return !!getVimStatus().match(/INSERT|REPLACE/);
      }

      function updateVimModeClass() {
        if (isInsertMode()) {
          editorDiv.classList.add("vim-insert");
        } else {
          editorDiv.classList.remove("vim-insert");
        }
      }

      function copyToClipboard(text) {
        _register = text;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(function() { fallbackCopy(text); });
        } else {
          fallbackCopy(text);
        }
      }

      function fallbackCopy(text) {
        const el = document.createElement("textarea");
        el.style.cssText = "position:fixed;opacity:0;top:0;left:0";
        el.value = text;
        document.body.appendChild(el);
        el.focus();
        el.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(el);
        editor.focus();
      }

      function pasteText(text, after) {
        if (!text) return;
        const pos = editor.getCursorPosition();
        const linewise = text.endsWith("\n");

        if (linewise) {
          const content = text.slice(0, -1);
          if (after) {
            const lineLen = editor.session.getLine(pos.row).length;
            editor.session.insert({ row: pos.row, column: lineLen }, "\n" + content);
            editor.moveCursorTo(pos.row + 1, 0);
          } else {
            editor.session.insert({ row: pos.row, column: 0 }, content + "\n");
            editor.moveCursorTo(pos.row, 0);
          }
        } else {
          if (after) {
            const line = editor.session.getLine(pos.row);
            const col = Math.min(pos.column + 1, line.length);
            editor.session.insert({ row: pos.row, column: col }, text);
          } else {
            editor.session.insert(pos, text);
          }
        }
      }

      function pasteFromClipboard(after) {
        if (_register) {
          pasteText(_register, after);
          return;
        }
        navigator.clipboard.readText().then(function(text) {
          pasteText(text, after);
        }).catch(function() {});
      }

      document.addEventListener("keydown", function(e) {
        if (!editor.container.contains(e.target)) return;

        setTimeout(updateVimModeClass, 0);

        if ((e.key === "y" || e.key === "d" || e.key === "x") && !editor.selection.isEmpty()) {
          const text = editor.getSelectedText();
          if (text) copyToClipboard(text);
          return;
        }

        if (e.key === "/" && isNormalMode()) {
          inVimSearchMode = true;
        }
        if (e.key === "Enter" || e.key === "Escape") {
          // / 検索を確定したら、以降の n / N は vim 標準の / 検索の単語で行う。
          if (e.key === "Enter" && inVimSearchMode) starSearchActive = false;
          inVimSearchMode = false;
        }
        if (inVimSearchMode) return;

        // * 検索後の n / N は同じ大文字小文字区別検索を繰り返す。
        // INSERT/REPLACE 以外なら処理する（starSearch 内で選択は解除される）。
        if (starSearchActive && (e.key === "n" || e.key === "N") && !isInsertMode()) {
          e.preventDefault();
          e.stopPropagation();
          starSearch(e.key === "N");
          return;
        }

        if (!isNormalMode()) {
          lastYTime = 0;
          lastDTime = 0;
          lastSTime = 0;
          return;
        }

        if (lastSTime > 0) {
          const elapsed = Date.now() - lastSTime;
          lastSTime = 0;
          if (elapsed < 1000) {
            if (e.key === "l" && typeof options.focusNext === "function") {
              e.preventDefault();
              e.stopPropagation();
              options.focusNext();
              return;
            }
            if (e.key === "h" && typeof options.focusPrev === "function") {
              e.preventDefault();
              e.stopPropagation();
              options.focusPrev();
              return;
            }
          }
        }

        if (e.key === "s") {
          e.preventDefault();
          e.stopPropagation();
          lastSTime = Date.now();
          return;
        }

        if (e.key === "y") {
          const now = Date.now();
          if (lastYTime > 0 && now - lastYTime < 1000) {
            lastYTime = 0;
            setTimeout(function() {
              const row = editor.getCursorPosition().row;
              copyToClipboard(editor.session.getLine(row) + "\n");
            }, 10);
          } else {
            lastYTime = now;
          }
          return;
        }

        lastYTime = 0;

        if (e.key === "d") {
          const now = Date.now();
          if (lastDTime > 0 && now - lastDTime < 1000) {
            lastDTime = 0;
            copyToClipboard(lastDLine + "\n");
          } else {
            lastDTime = now;
            lastDLine = editor.session.getLine(editor.getCursorPosition().row);
          }
          return;
        }

        lastDTime = 0;

        if (e.key === "x") {
          const pos = editor.getCursorPosition();
          const ch = editor.session.getLine(pos.row).charAt(pos.column);
          if (ch) copyToClipboard(ch);
          return;
        }

        if (e.key === "*") {
          e.preventDefault();
          e.stopPropagation();
          const pos = editor.getCursorPosition();
          const line = editor.session.getLine(pos.row);
          const wordRe = /\w+/g;
          let word = "";
          let m;
          while ((m = wordRe.exec(line)) !== null) {
            if (m.index <= pos.column && pos.column < m.index + m[0].length) {
              word = m[0];
              break;
            }
          }
          if (word) {
            starWord = word;
            starRange = null;
            starSearchActive = true;
            starSearch(false);
          }
          return;
        }

        if (e.key === "p" || e.key === "P") {
          e.preventDefault();
          e.stopPropagation();
          pasteFromClipboard(e.key === "p");
        }
      }, true);
    })();

    // API 等の外部ソースからテキストをセットする専用メソッド
    // setValue と異なり savedContent も更新するため「変更」インジケータが出ない
    editor.loadContent = function(text) {
      savedContent = text;
      editor.setValue(text, -1);
    };

    // 初期化完了コールバック
    if (typeof options.onReady === "function") {
      options.onReady(editor);
    }

    return editor;
  }

  global.vimify = vimify;
})(window);
