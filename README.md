# 本棚セレクト R18（成人向けサイト）

18歳以上向け。FANZAブックスの売れ筋を DMM Webサービス API で毎日自動取得し、静的サイトとして公開します。
全年齢版（本棚セレクト）とはリポジトリ・公開先を分けています。

## 構成
- Next.js（静的書き出し）→ Cloudflare Pages（Build: `npm run build`、Output: `out`、環境変数 `NODE_VERSION=22`）
- 入口（`/`）で年齢確認。「はい」を選ぶと `/books/` 以下を表示（30日間記憶）
- `scripts/fetch-dmm.mjs`：FANZAブックスの売れ筋とジャンルタグ（#ハッシュタグ）→ `data/books.json`
- GitHub Actions：毎朝データを更新して commit → Cloudflare Pages が再デプロイ
- サイト名・ジャンル：`config/site.mjs`

## 動かすまで
1. DMMアフィリエイトに登録し、API ID と API用アフィリエイトID（末尾 -990〜-999）を確認
2. GitHub の Settings → Secrets → Actions に `DMM_API_ID` と `DMM_AFFILIATE_ID` を登録
3. Actions の「Update books」を手動で1回実行
4. ジャンルを変えたいときは `node scripts/fetch-dmm.mjs --floors --site FANZA` でフロア一覧を確認して `config/site.mjs` を編集
5. `app/books/about/page.jsx` の運営者情報を記入
