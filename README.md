# ぴあノート LP（事前登録ページ）

「ピアノ好きが 集まるSNS」の事前登録（ウェイティングリスト）ページです。
デザインはキャンバスの「LP 5案」の **案1（ぬい日和型スタンダード）**。

## ファイル

| ファイル | 中身 |
|---|---|
| `index.html` | LP本体 |
| `style.css` | 見た目（アプリと同じ「夜のノクターン」の色） |
| `main.js` | 登録フォームの送信、画面下の固定バー、Metaピクセル。**設定は先頭の `CONFIG` だけ** |
| `privacy.html` | プライバシーポリシー（メールアドレスを集めるので必要） |
| `assets/screens/` | スマホに映すアプリ画面（タイムラインは緑バッジなし版） |
| `assets/icon/` | アプリアイコン（T2）。ファビコンとホーム画面用 |
| `assets/ogp.png` | LINEやXでURLを貼ったときに出る画像（1200×630） |

## しくみ

```
LPでメアドを入力 →「事前登録する」
   ↓ main.js が裏で Googleフォームに送る
Googleフォームの回答（スプレッドシート）に1行たまる
   ↓
LPに「事前登録ありがとうございます！」と表示
   ＋ Metaピクセルに「Lead（登録）」を送る（設定したとき）
```

GitHub Pages は表示するだけで保存ができないので、保存だけ Googleフォームに任せています。
`CONFIG` が空のあいだは、ボタンを押しても送らずに「ただいま準備中です」と出ます。

---

## 公開前・広告を出す前にやること

### 1. Googleフォームを作る（10分）

1. [Googleフォーム](https://forms.google.com) で新しいフォームを作る。タイトルは「ぴあノート 事前登録」など。
2. 質問を2つ作る。どちらも「記述式（短い回答）」。
   - 質問1: `メールアドレス`
   - 質問2: `流入元`（どの広告から来たかを記録する。不要なら作らなくてOK）
3. 右上の「設定」で、次の2つを **オフ** にする（ログインを求められると送信が失敗するため）。
   - 「メールアドレスを収集する」
   - 「回答を1回に制限する」
4. 「回答」タブ →「スプレッドシートにリンク」で、回答をためるシートを作る。

### 2. 送信先の番号を調べて `main.js` に書く（5分）

1. フォーム編集画面の右上「︙」→「事前入力したURLを取得」。
2. 質問1に `test@example.com`、質問2に `test` と入れて「リンクを取得」→「リンクをコピー」。
3. コピーしたURLはこんな形になっている：
   ```
   https://docs.google.com/forms/d/e/1FAIpQLSxxxx/viewform?usp=pp_url&entry.111111=test@example.com&entry.222222=test
   ```
4. `main.js` の先頭の `CONFIG` を書きかえる。
   - `GOOGLE_FORM_ACTION` … URLの `viewform` より前の部分の最後を `formResponse` にしたもの
     例: `'https://docs.google.com/forms/d/e/1FAIpQLSxxxx/formResponse'`
   - `ENTRY_EMAIL` … `test@example.com` の前の番号。例: `'entry.111111'`
   - `ENTRY_SOURCE` … `test` の前の番号。例: `'entry.222222'`（質問2を作らなかったら空のまま）

### 3. お問い合わせ先を書く（1分）

`privacy.html` の `【お問い合わせ先メールアドレス】` を、連絡を受けるメールアドレスに書きかえる。
登録の取り消しの連絡を受けるために必要。個人のメインのアドレスを出したくなければ、ぴあノート用に新しく Gmail を作るのがおすすめ。

### 4. 自分のスマホで登録テスト（2分）

公開したら、自分のメールアドレスで1回登録してみて、スプレッドシートに1行増えるか確かめる。
（もう一度試すときは、ブラウザの履歴とサイトデータを消す。登録済みの印がブラウザに残るため）

### 5. Metaピクセルを作る（広告を出す前に・任意）

1. Metaビジネスマネージャの「イベントマネージャ」→「データソースをつなぐ」→「ウェブ」でピクセルを作る。
2. 出てきたピクセルID（数字だけ）を `main.js` の `META_PIXEL_ID` に書く。
3. 登録が成功すると「Lead」イベントが送られるので、広告の最適化目標を「リード」にできる。

### 6. 広告のURLに「どこから来たか」を付ける（任意）

Instagram広告のリンク先URLの末尾に、次のように付けると、スプレッドシートの「流入元」に記録される。

```
https://yumayuma708.github.io/pianote/?utm_source=instagram&utm_campaign=test1
```

広告ごとに `utm_campaign` を変えると、どの広告が登録につながったか比べられる。

---

## 公開のしかた（GitHub Pages）

手順（初回）：

```bash
git init && git add . && git commit -m "ぴあノート LP を作成"
gh repo create pianote --public --source=. --push
gh api -X POST repos/yumayuma708/pianote/pages -f "source[branch]=main" -f "source[path]=/"
```

数分後に `https://yumayuma708.github.io/pianote/` で見られる。
リポジトリ名を `pianote` 以外にしたときは、`index.html` の `og:url` と `og:image` のURLも合わせて直す。

## 手元で見る

```bash
python3 -m http.server 8765
```

ブラウザで `http://localhost:8765/` を開く。

## 独自ドメインについて

需要があると分かってから取る。取ったら GitHub Pages の設定で Custom domain に入れ、`og:url` と `og:image` を新しいドメインに直す。
