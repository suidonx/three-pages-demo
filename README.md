# Skyloop

GitHub Pages だけで動く 3D フライトゲームのサンプルです。

[ブラウザで遊ぶ](https://suidonx.github.io/three-pages-demo/)

32 秒で 12 個のリングに挑戦します。飛行機の中心がリング内を通ると 1 点です。

- 矢印キーか WASD で上下左右に移動します。スマホでは画面をドラッグして、指を離すと直進します。
- Esc または P で一時停止と再開を切り替えます。
- ベストスコアはブラウザの localStorage に保存します。端末やブラウザ間では同期しません。

## 構成

Three.js の WebGL 2 描画、TypeScript のゲーム処理、Web Audio の効果音がすべてブラウザ上で動きます。機体や島もコードで生成します。API サーバーや外部 CDN は使いません。

## 開発と更新

Node.js 24 系を使用します。

```sh
npm ci
npm run dev
```

変更後は次のコマンドで判定をテストし、配信用ファイルを生成します。

```sh
npm test
npm run build
```

GitHub Pages は main ブランチの /docs を配信します。ソース変更とともに再生成した docs/index.html をコミットして main にプッシュすると更新されます。docs/index.html は単体でオフラインでも開けます。

コースと得点判定は src/flight.ts、描画と操作は src/main.ts、地形と機体は src/scenery.ts と src/shapes.ts で変更できます。
