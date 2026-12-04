# TypeLoop

表示された日本語や専門用語を、60秒間ローマ字で打ち続けるタイピング練習アプリです。
登録は不要で、入力した文字や練習記録はすべて利用者の端末の中にだけ保存されます。

<p>
  <img src="docs/images/home-noir.png" alt="ホーム画面（夜の藍テーマ）" width="64%">
  <img src="docs/images/home-mobile.png" alt="スマートフォンのホーム画面" width="30%">
</p>

- 公開版: <https://type-tau.vercel.app/>
- iOS アプリ: App Store 申請準備済み（手順は [`docs/ios-release.md`](docs/ios-release.md)）

## できること

| 機能                 | 内容                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------ |
| 60秒タイピング       | 5つのモード（日本語・コンサル用語・宅建用語・Gitコマンド・東京地名7,254件）                |
| ローマ字の柔軟な判定 | `shi`/`si`、`tsu`/`tu`、`n`/`nn` など複数の綴りを1文字ずつ判定。ミスしてもその場から続行   |
| 成績                 | スコア・WPM・CPM・精度・連続正解・苦手キーを毎回計算し、モードごとの自己ベストを保存       |
| 記録                 | 直近50回の詳細と、日ごとの最高スコア・回数のカレンダー（約10年分）。JSON で書き出し可能   |
| 宅建試験対策         | 令和8年度向け用語集446語、10問演習、50問/45問の本番模試、時間切れ提出、弱点分野からの出題 |
| コンサル実務辞典     | 用語の意味と使いどころを端末内で検索                                                       |
| 表示設定             | 夜の藍（既定）・原稿用紙・朱罫の3テーマ、表示密度、動きの抑制                              |
| スマホ対応           | 開始タップでキーボードを開き、キーボードに隠れない位置に出題と入力欄を保持                 |
| オフライン           | 一度開けば Service Worker で全画面がオフラインでも動作（iOS アプリは最初から端末内で完結） |

## 仕組み

### 全体像

サーバー・データベース・アカウントはありません。すべてのページはビルド時に静的 HTML として生成され、
タイピングの判定・採点・保存はブラウザの中で完結します。

```mermaid
flowchart LR
  subgraph Build["ビルド時"]
    SRC["Next.js App Router<br/>全ルートを事前生成"] --> HTML["静的 HTML / JS / CSS"]
    DATA["学習データ<br/>(取込スクリプトで生成)"] --> HTML
  end
  subgraph Deliver["配信"]
    HTML --> V["Vercel<br/>(現在の本番)"]
    HTML --> CF["Cloudflare Workers<br/>静的アセット (移行可能)"]
    HTML --> IOS["iOS アプリ<br/>Capacitor で同梱"]
  end
  subgraph Device["利用者の端末"]
    UI["React UI"] --> ENGINE["判定・採点<br/>(domain)"]
    UI --> LS[("localStorage<br/>記録・設定")]
    UI --> SW["Service Worker<br/>オフライン用キャッシュ"]
  end
  V --> UI
  CF --> UI
  IOS --> UI
```

### レイヤー構成

依存は常に内側（`domain`）に向かいます。境界違反はテストで機械的に検出します。

```mermaid
flowchart TB
  app["app/<br/>Next.js のルートとメタデータ"] --> presentation
  presentation["presentation<br/>React コンポーネント・ブラウザ用フック"] --> application
  presentation --> content
  presentation --> infrastructure
  infrastructure["infrastructure<br/>localStorage・音声のアダプター"] --> application
  application["application<br/>セッション状態・ポート(インターフェース)"] --> domain
  content["content<br/>学習データと出題カタログ"] --> domain
  domain["domain<br/>ローマ字判定・採点・分析<br/>(React にもブラウザにも依存しない)"]
```

| 層               | 主な責務                                     | 代表的なファイル                                    |
| ---------------- | -------------------------------------------- | --------------------------------------------------- |
| `domain`         | ローマ字の分割と判定、スコア計算、苦手キー分析 | `src/domain/typing/romanization-engine.ts`          |
| `application`    | 60秒時計、1セッションの状態遷移、保存ポート  | `src/application/session/typing-session-state.ts`   |
| `content`        | 各モードの出題データと遅延読み込み           | `src/content/training-set-catalog.ts`               |
| `infrastructure` | localStorage への保存・移行、Web Audio       | `src/infrastructure/persistence/storage-envelope.ts` |
| `presentation`   | 画面、キーボード・IME・ソフトキーボード対応 | `src/presentation/hooks/useTypingSession.ts`        |

詳細は [`docs/architecture.md`](docs/architecture.md) と [`docs/directory-structure.md`](docs/directory-structure.md) を正とします。

### 1回の練習の流れ

```mermaid
sequenceDiagram
  actor U as 利用者
  participant UI as 画面 (presentation)
  participant S as セッション (application)
  participant D as 判定・採点 (domain)
  participant R as 保存 (infrastructure)
  U->>UI: モードを選んで「60秒練習する」
  UI->>S: START（東京地名はここで遅延読み込み）
  loop 60秒間
    U->>UI: キー入力
    UI->>S: 入力文字
    S->>D: 綴りの候補と照合
    D-->>S: 正解 / ミス / 1語完了
    S-->>UI: 次の状態（音・表示を更新）
  end
  S->>D: スコア・WPM・精度・苦手キーを計算
  S->>R: 集計値だけを保存（入力文字列は保存しない）
  UI-->>U: 結果と「次の60秒」の目標
```

### 保存するデータ

`localStorage` の `typeloop:data` に1件の JSON として保存します。入力した文字列やキー入力の順番は保存せず、
成績の集計値だけを残します（[ADR-024](docs/adr/ADR-024-public-release-privacy-boundary.md)）。

```mermaid
erDiagram
  STORAGE_ENVELOPE ||--o{ SESSION : "直近50件"
  STORAGE_ENVELOPE ||--o{ DAILY_SCORE : "最大3,660日"
  STORAGE_ENVELOPE ||--|| SETTINGS : ""
  SESSION {
    string id
    string trainingSet
    number score
    object metrics "WPM・CPM・精度"
    array weakKeys "苦手キーの集計"
  }
  DAILY_SCORE {
    string dateKey "YYYY-MM-DD"
    number bestScore
    number sessionCount
  }
  SETTINGS {
    boolean soundEnabled
  }
```

表示設定（テーマ・密度・動き）は初回描画のちらつきを防ぐため、同じ端末の Cookie に保存します。

## 開発

Node.js 22.13 以降が必要です。

```bash
npm ci
npm run e2e:install   # Playwright のブラウザ（初回のみ）
npm run dev           # http://localhost:3000/
```

実装前に [`AGENTS.md`](AGENTS.md) を入口として読んでください。変更は [`CONTRIBUTING.md`](CONTRIBUTING.md) の手順で
feature ブランチから PR を作成します。`main` へ直接 push しません。

### よく使うコマンド

| コマンド               | 内容                                                                       |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run dev`          | 開発サーバー                                                               |
| `npm run build`        | 本番ビルド（Vercel と同じ）                                                |
| `npm run build:static` | 静的書き出し（`out/` と `_headers`。Cloudflare と iOS 用）                 |
| `npm run check:quick`  | 整形・生成物・コンテンツ・トークン・lint・型・unit・integration           |
| `npm run check`        | 上記＋カバレッジ・未使用コード・ビルド・バンドル予算・E2E（Chromium/WebKit） |
| `npm run check:ci`     | 上記＋依存の互換性・秘密情報の検出・High 以上の脆弱性                       |
| `npm run ios:sync`     | 静的書き出しを iOS プロジェクトへ反映                                      |
| `npm run ios:open`     | Xcode で iOS プロジェクトを開く（macOS）                                   |

### 品質ゲート

```mermaid
flowchart LR
  A["check:quick<br/>format・生成物・lint・型<br/>unit・integration"] --> B["check<br/>coverage・dead code・build<br/>bundle 予算・E2E 2エンジン"]
  B --> C["check:ci<br/>依存互換・secret scan<br/>npm audit (High 以上で失敗)"]
```

アクセシビリティ（axe による WCAG 2.1 AA）、全テーマのコントラスト比、タップ領域 44px、
1280×720 でホームがスクロールなしに収まること、ビジュアルリグレッションも E2E で検査します。
詳細は [`docs/quality-harness.md`](docs/quality-harness.md) を参照してください。

### CI / CD

```mermaid
flowchart LR
  BR["feature ブランチ"] -->|push| PR["Pull Request"]
  PR -->|"Actions → CI → Run workflow<br/>(最新 SHA を指定)"| FULL["Full CI<br/>check:ci 一式"]
  FULL -->|成功| MERGE["main へマージ"]
  MERGE --> MAINCI["main で Full CI を1回"]
  MERGE --> DEPLOY["本番デプロイ<br/>(main のみ)"]
```

PR の更新ごとには CI を走らせず、マージ前に最新 SHA で1回だけ実行します（[ADR-025](docs/adr/ADR-025-cost-aware-manual-validation.md)）。

## デプロイ

### 現在: Vercel

標準的な Next.js アプリとして Vercel にデプロイしています。Git 連携の自動デプロイは `main` のみです。
手順は [`docs/manual-ci-cd.md`](docs/manual-ci-cd.md) を参照してください。

### Cloudflare へ移す場合

全ルートが静的なので、Worker を動かさずに静的アセットだけで配信できます（[ADR-026](docs/adr/ADR-026-static-export-and-ios-shell.md)）。

1. Cloudflare ダッシュボードの Workers & Pages で、このリポジトリを接続する
2. ビルドコマンドを `npm run build:static`、デプロイコマンドを `npx wrangler deploy` にする
   （設定は [`wrangler.jsonc`](wrangler.jsonc)。セキュリティヘッダーは `out/_headers` に自動生成）
3. 動作を確認してから独自ドメインを割り当て、Vercel 側のプロジェクトを停止する

## iOS アプリ

[Capacitor](https://capacitorjs.com/) で静的書き出しをそのまま同梱したネイティブアプリです。
ネットワーク通信は行わず、プライバシーマニフェストも「収集データなし」です。

```bash
npm run ios:sync   # Web をビルドして ios/ に反映
npm run ios:open   # Xcode で開く（macOS）
```

署名・審査・公開の手順は [`docs/ios-release.md`](docs/ios-release.md) にまとめています。

## 学習データの取り込み

元データを更新したときは取込スクリプトを再実行します。`src/content/generated/` の JSON は手で編集しません。

```bash
npm run import:consulting -- "/path/to/Consulting_Playbook_Dictionary_JA.xlsx"
npm run import:takken -- "/path/to/takken-glossary.tsv"
npm run import:tokyo
npm run import:git
```

機密資料・個人情報・再識別できる仮名化データは、取込元にも生成物にも含めません
（[ADR-024](docs/adr/ADR-024-public-release-privacy-boundary.md)）。

## ドキュメント

| 文書                                                                     | 内容                                   |
| ------------------------------------------------------------------------ | -------------------------------------- |
| [`docs/architecture.md`](docs/architecture.md)                           | 層の責務と依存方向                     |
| [`docs/design-system.md`](docs/design-system.md)                         | デザイントークンとテーマ               |
| [`docs/quality-harness.md`](docs/quality-harness.md)                     | テストと品質ゲート                     |
| [`docs/release-checklist.md`](docs/release-checklist.md)                 | 公開前チェックリスト                   |
| [`docs/ios-release.md`](docs/ios-release.md)                             | iOS アプリの署名・申請手順             |
| [`docs/adr/`](docs/adr/README.md)                                        | 設計判断の記録（ADR-001〜026）         |
| [`SECURITY.md`](SECURITY.md)                                             | 脆弱性の報告方法                       |
