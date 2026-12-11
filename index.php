<?php
?>
<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <title>Ace + Vim</title>
  <style>
    body { margin:20px; font-family:sans-serif; }
  </style>
  <script src="ace.vim.js"></script>
</head>
<body>
  <textarea id="editor1" style="width:600px;height:300px;"></textarea>
  <textarea id="editor2" style="width:600px;height:300px;"></textarea>

  <script>
    var _editor1 = null; // editor1 の Ace インスタンスを保持
    var _editor2 = null; // editor2 の Ace インスタンスを保持

    vimify("editor1", {
      colorTheme: 'solarized', // light | dark | solarized | monokai
      onReady: function(editor) {
        _editor1 = editor; // vim 化完了後にインスタンスを受け取る
      },
      focusNext: function() {
        if (_editor2) _editor2.focus(); // s l で右の editor2 へ移動
      },
      onSave: function(content) {
        console.log('TODO 保存処理1', content);
      }
    });
    vimify("editor2", {
      onReady: function(editor) {
        _editor2 = editor;
      },
      focusPrev: function() {
        if (_editor1) _editor1.focus(); // s h で左の editor1 へ移動
      },
      onSave: function(content) {
        console.log('TODO 保存処理2', content);
      }
    });
  </script>

  <!-- ▼ API からテキストを取得して editor1 にセットする処理（vim.js とは独立） -->
  <script>
    // 実際の API 呼び出しに置き換える場合:
    // fetch('/api/get-text.php')
    //   .then(function(r) { return r.json(); })
    //   .then(function(data) {
    //     if (_editor1) _editor1.loadContent(data.text);
    //   });

    // サンプル: setTimeout で API 取得を模擬
    setTimeout(function() {
      var text = 'サンプルテキスト'; // ← API レスポンスから取得した値
      if (_editor1) {
        _editor1.loadContent(text); // setValue と異なり「変更」が出ない
      }
    }, 500);
  </script>
</body>
</html>
