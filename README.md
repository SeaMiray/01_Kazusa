# Kazusa Official Website

熊本を拠点に活動するラッパー、Kazusaの公式サイト。AstroとTypeScriptで構築しています。

[公式サイト](https://seamiray.github.io/01_Kazusa/) ・ [Music](https://seamiray.github.io/01_Kazusa/#music) ・ [デプロイ履歴](https://github.com/SeaMiray/01_Kazusa/actions/workflows/pages.yml)

## 開発

Node.js 26 と npm を使います。

```sh
npm ci
npm run dev
```

- 作品、プロフィール、配信先は [src/catalog.ts](src/catalog.ts) で管理します。作品は新しい順に登録し、正方形の画像を public/covers に追加してください。
- ジャケットの描画は [src/jacket.ts](src/jacket.ts)、操作は [src/experience.ts](src/experience.ts)、見開きの演出は [src/motion.ts](src/motion.ts) で調整できます。
- 写真とジャケットのクレジットはサイト末尾の Credits、書体とアイコンのライセンスは [public/licenses](public/licenses) にあります。

## ビルドと自動公開

main へのプッシュで [GitHub Actions](.github/workflows/pages.yml) が型検査とビルドを実行します。ビルドと公開には軽量な ubuntu-slim を使用します。Node.js は 26.14.0 に固定し、依存関係は npm ci で復元します。

ビルドが成功すると dist の内容を GitHub Pages に公開します。公開時は Pages から取得した URL を SITE_URL に設定し、サブディレクトリのパスと共有用メタデータに反映します。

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
node qa/motion.mjs
node qa/touch.mjs
```
