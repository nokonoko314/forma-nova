# Forma Nova

Forma Nova のホームページです。https://nokonoko314.github.io/forma-nova/

ビルドは要りません。ファイルを直すと、そのまま反映されます。

- `index.html`：トップ。ブランドの説明、アプリの一覧、ブランドの詳細
- `studysync.html`、`ori.html`：アプリごとのページ
- `style.css`（見た目）、`main.js`（動き）、`turn.js`（ページを移るときの動き）

アプリを足すときは、`studysync.html` を複製してアプリのページを作り、`index.html` の一覧にカード（`li.card`）を1つ足します。「次のアプリ」の枠は、最後に残しておきます。書き方は、それぞれのファイルの中のコメントにあります。画像は `img/` に置きます。ほかの人のソフトをもとにしたものは、`ori.html` と同じ形で元のソフトを書きます。

フォントは `fonts/` に、このページで使う文字だけを入れています。足りない文字は Google Fonts から読み込まれます。
