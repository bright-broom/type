# iOS アプリの署名・申請手順

TypeLoop の iOS 版は、静的書き出し（`npm run build:static`）を Capacitor で同梱したアプリです。
通信を行わず、記録は端末内の WebView ストレージにだけ保存されます。設計判断は
[ADR-026](adr/ADR-026-static-export-and-ios-shell.md) を参照してください。

ここから先は Apple のアカウントと Mac が必要な作業で、リポジトリの外で人が行います。

## 0. 前提

| 項目                    | 内容                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Apple Developer Program | 年会費 99 米ドル（Apple Developer アプリ経由の日本価格は 12,800 円）。個人登録では本名が販売者名になります |
| Mac                     | 最新の Xcode が入っていること                                                         |
| Node.js                 | 22.13 以降（`.nvmrc`）                                                                |
| Bundle ID               | `io.github.brightbroom.typeloop`（変える場合は `capacitor.config.ts` と Xcode の両方） |

## 1. ビルドして Xcode で開く

```bash
npm ci
npm run ios:sync   # out/ を作り ios/App/App/public へコピー
npm run ios:open   # Xcode が開く
```

Xcode で次を設定します。

1. **Signing & Capabilities** → Team に自分の Apple Developer チームを選ぶ（自動署名）
2. **General** → Version（例: `1.0.0`）と Build（申請ごとに 1 ずつ増やす）を設定
3. シミュレーターと実機で起動し、次を確認する
   - ホームで各モードを切り替えて 60 秒練習が最後まで動く
   - ソフトウェアキーボードで入力でき、出題が隠れない
   - 表示設定のテーマがアプリを再起動しても保持される
   - 機内モードでもすべての画面が開く

## 2. App Store Connect の準備

[App Store Connect](https://appstoreconnect.apple.com/) で新規 App を作成します。

| 項目                   | 入力例                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| 名前                   | TypeLoop                                                                                       |
| サブタイトル           | 60秒のローマ字タイピング練習                                                                   |
| プライマリ言語         | 日本語                                                                                         |
| カテゴリ               | 教育（サブ: 仕事効率化）                                                                       |
| 価格                   | 無料                                                                                           |
| プライバシーポリシー URL | `https://<公開ドメイン>/privacy`                                                              |
| App のプライバシー     | 「データの収集なし」                                                                           |
| 年齢制限               | 質問にすべて「なし」と回答（4+ になる想定）                                                    |
| 輸出コンプライアンス   | 暗号化なし（`ITSAppUsesNonExemptEncryption = false` を Info.plist に設定済み）                 |

### 説明文の例

> 表示された言葉を 60 秒間ローマ字で打ち続ける、タイピング練習アプリです。
>
> ・日本語の基礎から、コンサル用語、宅建用語 446 語、Git コマンド、東京の地名 7,254 件まで 5 つのモード
> ・「shi / si」「tsu / tu」など複数のローマ字表記をそのまま受け付けます
> ・スコア、WPM、精度、苦手なキーを毎回表示し、日ごとの最高スコアをカレンダーで確認できます
> ・宅建試験の 10 問演習と本番形式の模試つき
> ・登録不要。入力した文字や記録は端末の外に送信されません

キーワード例: `タイピング,ローマ字,練習,宅建,キーボード,ブラインドタッチ,資格,地名`

### スクリーンショット

`assets/app-store/` に生成済みです（`node scripts/capture-app-store-screenshots.mjs` で再生成）。

| 区分              | サイズ（縦）  | ファイル                          |
| ----------------- | ------------- | --------------------------------- |
| iPhone 6.9 インチ | 1320 × 2868   | `assets/app-store/iphone-*.png`   |
| iPad 13 インチ    | 2064 × 2752   | `assets/app-store/ipad-*.png`     |

## 3. アップロードと審査

1. Xcode で **Any iOS Device (arm64)** を選び、**Product → Archive**
2. Organizer で **Distribute App → App Store Connect → Upload**
3. App Store Connect の TestFlight で内部テストを行う
4. バージョン情報にビルドを紐づけ、**審査に提出**

### 審査で指摘されやすい点

- **ガイドライン 4.2（最低限の機能）**: Web サイトを表示するだけのアプリは却下されやすいため、
  本アプリはすべての画面と学習データを同梱し、オフラインで完結させています。審査メモにその旨を書き添えます。
- **ガイドライン 5.1（プライバシー）**: 通信がないこと、記録は端末内だけに保存されることを審査メモに記載します。
- iPad 対応（`TARGETED_DEVICE_FAMILY = 1,2`）のため、iPad の 13 インチのスクリーンショットも必要です。
  iPad を外す場合は Xcode の Supported Destinations から iPad を削除します。

## 4. 更新するとき

```bash
npm run ios:sync
```

Xcode で Build 番号を上げて Archive し、同じ手順でアップロードします。Web 側の変更はすべて
`ios:sync` で取り込まれるため、ネイティブコードの変更は通常不要です。
