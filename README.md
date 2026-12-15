# ぴあノート LP（事前登録ページ）

「ピアノ好きが 集まるSNS」の事前登録（ウェイティングリスト）ページです。
デザインはキャンバスの「LP 5案」の **案1（ぬい日和型スタンダード）**。

## ファイル

| ファイル | 中身 |
|---|---|
| `index.html` | LP本体 |
| `style.css` | 見た目（アプリと同じ「夜のノクターン」の色） |
| `main.js` | 登録フォームの送信、経路の判定、画面下の固定バー、Metaピクセル・PostHog。**設定は先頭の `CONFIG` だけ** |
| `privacy.html` | プライバシーポリシー（メールアドレスを集めるので必要） |
| `terms.html` | アプリの利用規約（アプリの 設定 → 利用規約 と同じ文章。App Store の審査で使う） |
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

### 6. 「どこから来たか」を記録する

LPは、来た人ごとに経路を判定して、ブラウザに「最初に来た経路」を覚えておく。
（インスタで見て、あとで検索して登録した人も「インスタ」と分かる）

判定の順番：URLの目印（utm_*）→ どのサイトから来たか → どのアプリの中のブラウザか（インスタ・LINE・Facebook）→ どれもなければ「direct」。
X やインスタのアプリ内ブラウザは「どのサイトから来たか」を消すことが多いので、**貼るリンクには必ず目印を付ける**。

#### 経路ごとのリンク（ここに書いたものを使う）

| 貼る場所 | リンク |
|---|---|
| X のプロフィール | `https://yumayuma708.github.io/pianote/?utm_source=x&utm_medium=profile` |
| X の投稿 | `https://yumayuma708.github.io/pianote/?utm_source=x&utm_medium=post` |
| インスタのプロフィール | `https://yumayuma708.github.io/pianote/?utm_source=instagram&utm_medium=profile` |
| インスタのストーリーズのリンク | `https://yumayuma708.github.io/pianote/?utm_source=instagram&utm_medium=story` |
| インスタ広告（画像ごとに `utm_content` を変える） | `https://yumayuma708.github.io/pianote/?utm_source=instagram&utm_medium=ad&utm_content=feed1` |
| 友だちに LINE で送る | `https://yumayuma708.github.io/pianote/?utm_source=friend&utm_medium=line` |
| 自社アプリ（ふよみクイズ） | `https://yumayuma708.github.io/pianote/?utm_source=app&utm_medium=fuyomi` |
| 自社アプリ（絶対音感マスター） | `https://yumayuma708.github.io/pianote/?utm_source=app&utm_medium=zettai` |

#### 事前登録に経路を残す（Googleフォームに質問を1つ足す）

1. Googleフォーム「ぴあノート_Waiting List」に、記述式の質問「流入元」を足す（必須にはしない）。
2. 「︙」→「事前入力したURLを取得」で、流入元に `test` と入れてリンクを取得し、`test` の前の `entry.数字` を調べる。
3. `main.js` の `ENTRY_SOURCE` に入れる。

スプレッドシートのメアドの横に `instagram / ad / feed1` のように入る。
最初に来た経路と登録したときの経路がちがうときは `instagram / profile（登録時: direct）` のように両方入る。

#### LPを開いた数を数える（PostHog）

1. [PostHog](https://posthog.com) でアカウントとプロジェクトを作る（アプリでも同じものを使う）。
2. プロジェクトのキー（`phc_` ではじまる）を `main.js` の `POSTHOG_KEY` に入れる。地域を EU にしたら `POSTHOG_HOST` を `https://eu.i.posthog.com` にする。
3. PostHog に届く出来事：
   - `$pageview` … LPを開いた（URLの目印も一緒に届く）
   - `signup_start` … 登録欄に入力しようとした
   - `signup` … 登録できた（メールアドレスは送らない）
   - すべてに `first_source`・`first_medium`・`first_content`（最初に来た経路）が付く
4. PostHog の画面で、`first_source` ごとに「開いた → 入力しようとした → 登録した」のファネルを作ると、経路ごとの登録率が分かる。

---

## アプリがリリースされたらやること

`main.js` の `CONFIG.APP_STORE_URL` に、App Store のアプリのページを入れて公開するだけです。
例: `APP_STORE_URL: 'https://apps.apple.com/jp/app/id1234567890'`

入れると、見る人のスマホによって表示が変わります。

| 見る人 | 表示 |
|---|---|
| iPhone・iPad | メール欄が消えて「App Storeでダウンロード」ボタンになる。ヘッダーと画面下のボタンも「ダウンロード」 |
| Android・PC | 「Android版のお知らせを受け取る」の登録フォーム。iPhone の人向けに App Store へのリンクも出す |

- Android の人が登録すると、スプレッドシートの「流入元」の最後に【Android版待ち】と付く。
- App Store へ進んだ数は、Meta に `AppStoreClick`（独自イベント）、PostHog に `app_store_click` として記録する。
- ページのタイトルや、URL を貼ったときの説明文（`index.html` の `<title>` と `description`）は「事前登録受付中」のままなので、リリース後に書きかえる。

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
