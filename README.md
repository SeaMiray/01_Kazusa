# Kazusa Official Website

熊本を拠点に活動するラッパー、Kazusaの公式サイト。AstroとTypeScriptで構築しています。

[公式サイト](https://01-kazusa.pages.dev/) ・ [Music](https://01-kazusa.pages.dev/#music) ・ [Video](https://01-kazusa.pages.dev/#video) ・ [Profile](https://01-kazusa.pages.dev/#profile) ・ [Links](https://01-kazusa.pages.dev/#links) ・ [Tightrope](https://01-kazusa.pages.dev/music/tightrope/)

## 開発

Node.js 26 と npm を使います。

```sh
npm ci
npm run dev
```

- 作品、プロフィール、配信先は [src/catalog.ts](src/catalog.ts) で管理します。作品は新しい順に登録し、正方形の画像を public/covers に追加してください。
- 作品ごとのページは `/music/作品ID/` に生成されます。共有済みのリンクを保つため、公開後は作品IDを維持してください。新しいIDには半角英小文字、数字、ハイフンを使います。
- [表紙](src/components/Opening.astro) は本人写真と最新作を表示します。[光と文字の演出](src/styles/opening.css) と [写真上の操作](src/opening.ts) を分けています。表紙を変更したら、プレビューを起動して node qa/share.mjs で共有画像を更新してから再ビルドしてください。
- ジャケットの描画は [src/jacket.ts](src/jacket.ts)、操作は [src/experience.ts](src/experience.ts)、見開きの演出は [src/motion.ts](src/motion.ts) で調整できます。
- [Video](src/components/Video.astro) は [雨粒の動き](src/glass.ts) と [映像の構図](src/styles/video.css) を分けて管理しています。MVを追加する際は catalog.ts の videos に収録作品のIDとYouTubeのURLを登録し、対応する曲の video にも同じURLを設定すると曲番が表示されます。still はサイト用の雨のレイヤーに使用する写真です。
- [Profile](src/components/Profile.astro) の写真は作品IDと熊本市電の写真で構成しています。[写真の操作](src/profile.ts) は横スワイプ、タップ、長押し、左右キー、スペースキーに対応します。引用は [TuneCore JapanのKazusaのプロフィール](https://www.tunecore.co.jp/artists?id=1125266) に掲載された一節です。文章の編集時は catalog.ts の artist.quote と artist.bio を分けて管理してください。
- [Links](src/components/Links.astro) の4つのリンクはヘッダーと同じ artist.links から生成します。表紙と最後の一節は artist.refrain で共通です。最後のジャケットには作品ID moon の「荒城の月」を使用しています。[罫線の揺れと表紙へ戻る動き](src/outro.ts) は無音です。
- 写真とジャケットのクレジットはサイト末尾の Credits、書体とアイコンのライセンスは [public/licenses](public/licenses) にあります。

## ビルドと自動公開

公式サイトは Cloudflare Pages の Git 連携で公開しています。main へのプッシュでビルドし、dist を配信します。公開 URL は SITE_URL、CF_PAGES_URL の順で使用します。独自ドメインを設定する場合は本番用の SITE_URL も変更してください。

[GitHub Pages 向けのワークフロー](.github/workflows/pages.yml) は独立して動きます。ubuntu-slim で型検査とビルドを実行し、GitHub Pages のサブディレクトリに合わせて出力します。

ローカルでは SITE_URL を設定せずに、次の順に実行します。

```sh
npm run check
npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

## ブラウザでの検証

プレビューの起動中に別のターミナルで実行します。テストは現在の作品数、曲名、リンクを照合します。作品追加時には期待値も更新してください。

```sh
npx playwright install chromium webkit
npm test
node qa/browser.mjs --webkit
node qa/layout.mjs
node qa/opening.mjs
node qa/motion.mjs
node qa/touch.mjs
node qa/booklet.mjs
node qa/video.mjs
node qa/profile.mjs
node qa/links.mjs
```
