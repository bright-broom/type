import Link from "next/link";
import type { CSSProperties } from "react";
import type { CompletedSession } from "../../../application/session/session-types.ts";
import type { TrainingSet } from "../../../domain/prompts/prompt-types.ts";
import { PageShell } from "../layout/PageShell.tsx";
import { PRACTICE_MODES, practiceMode, sampleRomaji } from "./practice-modes.ts";
import styles from "./HomeScreen.module.css";

type HomeScreenProps = {
  best: CompletedSession | null;
  history: ReadonlyArray<CompletedSession>;
  retainedHistory: ReadonlyArray<CompletedSession>;
  selectedMode: TrainingSet;
  onSelectMode: (mode: TrainingSet) => void;
  onStart: () => void;
  onShowPlaybook: () => void;
  onShowTakkenGlossary: () => void;
  onShowHistory: () => void;
  aborted: boolean;
  startPending?: boolean;
  startError?: string | null;
};

/** Share of the sample romaji the highlighter covers, as if typing were under way. */
const SAMPLE_TYPED_RATIO = 0.45;

function latestFor(
  trainingSet: TrainingSet,
  history: ReadonlyArray<CompletedSession>,
  retainedHistory: ReadonlyArray<CompletedSession>,
): CompletedSession | undefined {
  return [...history, ...retainedHistory].find((session) => (session.trainingSet ?? "japanese") === trainingSet);
}

export function HomeScreen({
  best,
  history,
  retainedHistory,
  selectedMode,
  onSelectMode,
  onStart,
  onShowPlaybook,
  onShowTakkenGlossary,
  onShowHistory,
  aborted,
  startPending = false,
  startError = null,
}: HomeScreenProps) {
  const mode = practiceMode(selectedMode);
  const romaji = sampleRomaji(mode);
  const typedLength = Math.max(1, Math.round(romaji.length * SAMPLE_TYPED_RATIO));
  const latest = latestFor(selectedMode, history, retainedHistory);
  const sampleStyle = { "--sample-typed-steps": typedLength } as CSSProperties;

  return (
    <PageShell width="default" spacing="none" className={styles.home} data-home-root tabIndex={-1}>
      <header className={styles.intro}>
        <h1 id="hero-title">60秒、ローマ字で打つ。</h1>
        <p>表示された言葉をローマ字で入力します。登録は不要で、記録はこの端末にだけ残ります。</p>
      </header>

      {aborted ? (
        <p className={styles.notice} role="status">
          練習を途中で終了しました。続けるときは、もう一度はじめてください。
        </p>
      ) : null}

      <section className={styles.practice} id="quick-start" aria-labelledby="mode-title" tabIndex={-1}>
        <h2 id="mode-title" className="a11y-only">
          練習する言葉を選ぶ
        </h2>
        <fieldset className={styles.modes} aria-label="練習モード">
          {PRACTICE_MODES.map((option) => (
            <label className={styles.mode} data-mode-option key={option.id}>
              <input
                type="radio"
                name="training-mode"
                value={option.id}
                checked={selectedMode === option.id}
                data-start-shortcut="true"
                onChange={() => onSelectMode(option.id)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>

        <figure className={styles.sheet} aria-labelledby="sample-caption">
          <div className={styles.cells} aria-hidden="true">
            {Array.from(mode.sample.text).map((character, index) => (
              <span key={`${mode.id}-${index}`}>{character}</span>
            ))}
          </div>
          <p className={styles.romaji} key={mode.id} style={sampleStyle}>
            <span className="a11y-only">{mode.sample.text}の入力例：</span>
            <mark>{romaji.slice(0, typedLength)}</mark>
            {romaji.slice(typedLength)}
          </p>
          <figcaption id="sample-caption">{mode.detail}</figcaption>
        </figure>

        <div className={styles.startRow}>
          <button
            className={`primary-button ${styles.startButton}`}
            type="button"
            onClick={onStart}
            disabled={startPending}
          >
            <span>{startPending ? "データを読み込んでいます…" : `${mode.name}を60秒練習する`}</span>
            <kbd>Enter</kbd>
          </button>
          <section className={styles.record} aria-label="前回の記録" aria-live="polite">
            {latest ? (
              <>
                <dl>
                  <div>
                    <dt>前回</dt>
                    <dd>{latest.metrics.wpm} WPM</dd>
                  </div>
                  <div>
                    <dt>精度</dt>
                    <dd>{latest.metrics.accuracy}%</dd>
                  </div>
                  <div>
                    <dt>自己ベスト</dt>
                    <dd>{best?.score.toLocaleString("ja-JP") ?? "—"}点</dd>
                  </div>
                </dl>
                <button className="text-button" data-focus-key="home-history" type="button" onClick={onShowHistory}>
                  記録をすべて見る
                </button>
              </>
            ) : (
              <p>{mode.name}の記録はまだありません。1回目のスコアがここに出ます。</p>
            )}
          </section>
        </div>
        {startError ? (
          <p className={styles.notice} role="alert">
            {startError}
          </p>
        ) : null}
      </section>

      <section className={styles.reference} aria-labelledby="reference-title">
        <h2 id="reference-title">調べてから練習する</h2>
        <ul>
          <li>
            <Link href="/takken">宅建試験対策</Link>
            <span>10問演習と本番形式の模試</span>
          </li>
          <li>
            <button data-focus-key="home-takken" type="button" onClick={onShowTakkenGlossary}>
              宅建用語集
            </button>
            <span>446語を分野や重要度で検索</span>
          </li>
          <li>
            <button data-focus-key="home-playbook" type="button" onClick={onShowPlaybook}>
              コンサル実務辞典
            </button>
            <span>用語の意味と使いどころ</span>
          </li>
        </ul>
      </section>
    </PageShell>
  );
}
