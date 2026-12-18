# 神椿TCG BeMaster(v1.00) ブラウザー版（非公式）

個人が作った非公式のページです。KAMITSUBAKI STUDIO、KAMITSUBAKI CARD GAME の公式サイトとは関係ありません。カードの文と公式 Q&A：©KAMITSUBAKI STUDIO

KAMITSUBAKI CARD GAME の 2 つのデッキを、ブラウザーの中で対局させるページです。片方または両方を自分で操作し、もう片方をデッキの AI に任せられます。スマートフォンでも使えます。

- 計算はすべて、開いた人のブラウザーの中で行います（Pyodide：ブラウザーで動く Python）。初めて開くときは約 15 MB を読み込みます。
- 対局の記録は、そのブラウザーの中だけに残ります。どこにも送りません。「記録を開く」から zip に書き出せます。
- 新しい公式デッキコードを入れたときだけ、そのコードを中継先（Cloudflare に置いた小さなプログラム）を通して公式サイトに送り、デッキの内容を受け取ります。ほかには何も送りません。

## メニューのデッキ

公式サイトの「[デッキ紹介](https://tcg.kamitsubaki.jp/news_category/deck/)」で公開された、公式大会の優勝・全勝のデッキです（メインデッキの 60 枚）。ほかのデッキは、公式デッキコードを貼ると使えます。

| メニューの名前 | デッキ | 大会 | 使用 | 出どころ |
|---|---|---|---|---|
| KCS3 | LO | 第3回 KAMITSUBAKI CHAMPIONSHIP 2026（2026-09-12/13）優勝 | じょっちん_奏札者 さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/4368/) |
| KCS2 | ニューロマハンデス | 第2回 KAMITSUBAKI CHAMPIONSHIP 2026（2026-06-20/21）優勝 | Caris_Waic さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/3436/) |
| KCS1 | 夕凪機派流 | 第1回 KAMITSUBAKI CHAMPIONSHIP 2026（2026-02-14/15）優勝 | XEX_Waic さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/2963/) |
| KGC25 | かきょみこントロール | KAMITSUBAKI GRAND CHAMPIONSHIP 2025（2025-12-13/14）優勝 | からお さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/2810/) |
| IBA3A | ゆうなぎおめがぁ | 第3回 KAMITSUBAKI FAN LIVE MATCH in IBA（2026-06-07）全勝 | wis さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/3407/) |
| IBA3B | 白単 | 第3回 KAMITSUBAKI FAN LIVE MATCH in IBA（2026-06-07）全勝 | 千羽鶴@椿ノ戯レ さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/3400/) |
| NAGOYA | うな | KAMITSUBAKI FAN LIVE MATCH in NAGOYA（2026-04-04）全勝 | イズモ@うなピポ さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/3000/) |
| IBA2A | IBAイベント用 | 第2回 KAMITSUBAKI FAN LIVE MATCH in IBA（2026-01）全勝 | あわき さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/2954/) |
| IBA2B | IBAニューロマVITTE | 第2回 KAMITSUBAKI FAN LIVE MATCH in IBA（2026-01）全勝 | けつあゴン@SSS さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/2953/) |
| IBA2C | 姫凪機α　rev3 IBA ver | 第2回 KAMITSUBAKI FAN LIVE MATCH in IBA（2026-01）全勝 | ななうら さん | [公式サイトの記事](https://tcg.kamitsubaki.jp/news/2951/) |

ここのファイルは、プログラムの `tools/make_web.py` が作ったものです。
