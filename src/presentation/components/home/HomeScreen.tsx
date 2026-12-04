import Link from "next/link";
import type { CompletedSession, SessionTrainingSet } from "../../../application/session/session-types.ts";
import type { TrainingSet } from "../../../domain/prompts/prompt-types.ts";
import { PageShell } from "../layout/PageShell.tsx";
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

const MODES: ReadonlyArray<{
  id: TrainingSet;
  label: string;
  detail: string;
}> = [
  { id: "japanese", label: "日本語", detail: "基礎と日常語" },
  { id: "consulting", label: "コンサル", detail: "実務用語" },
  { id: "takken", label: "宅建", detail: "試験用語" },
  { id: "git", label: "Git", detail: "公式コマンド" },
  { id: "tokyo", label: "東京地名", detail: "駅・川・公園など" },
];

const MODE_LABELS: Record<SessionTrainingSet, string> = {
  japanese: "日本語",
  consulting: "コンサル用語",
  takken: "宅建用語",
  git: "Gitコマンド",
  tokyo: "東京地名",
  retired: "終了したモード",
};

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
  const selectedModeLabel = MODE_LABELS[selectedMode];
  const progressHistory = [...history, ...retainedHistory].filter(
    (session, index, sessions) => sessions.findIndex((candidate) => candidate.id === session.id) === index,
  );
  const selectedModeHistory = progressHistory.filter(
    (completedSession) => (completedSession.trainingSet ?? "japanese") === selectedMode,
  );
  const latest = selectedModeHistory[0];

  const nextFocus = latest
    ? latest.metrics.accuracy >= 97
      ? "精度は安定。次は一定のリズムを意識。"
      : "速さより正確さ。ミスを1つ減らすところから。"
    : "まずは60秒。結果を見て次の一手を決めよう。";

  return (
    <PageShell width="default" spacing="none" className={styles.home} data-home-root tabIndex={-1}>
      <section className={styles.primary} aria-labelledby="hero-title">
        <div className={styles.intro}>
          <div className={styles.eyebrow}>
            <span /> NO LOGIN · START IN ONE TAP
          </div>
          <h1 className={styles.title} id="hero-title">
            60秒で、
            <br />
            <em>昨日より軽く。</em>
          </h1>
          <p className={styles.lede}>迷う時間をなくして、正確さとリズムだけに集中するタイピング習慣。</p>
        </div>

        {aborted ? (
          <p className={styles.notice} role="status">
            セッションを終了しました。モードを選んですぐ再開できます。
          </p>
        ) : null}

        <section className={styles.quickStart} id="quick-start" aria-labelledby="mode-title" tabIndex={-1}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionIndex}>QUICK START</span>
              <h2 id="mode-title">練習モードを選ぶ</h2>
            </div>
            <span>各60秒</span>
          </div>
          <fieldset className={styles.modePicker} aria-label="練習モード">
            {MODES.map((mode) => (
              <label
                className={`${styles.modeOption} ${selectedMode === mode.id ? styles.modeOptionSelected : ""}`}
                data-mode-option
                key={mode.id}
              >
                <input
                  type="radio"
                  name="training-mode"
                  value={mode.id}
                  checked={selectedMode === mode.id}
                  data-start-shortcut="true"
                  onChange={() => onSelectMode(mode.id)}
                />
                <span>{mode.label}</span>
                <small>{mode.detail}</small>
              </label>
            ))}
          </fieldset>
          <div className={styles.startRow}>
            <button
              className={`primary-button ${styles.startButton}`}
              type="button"
              onClick={onStart}
              disabled={startPending}
            >
              <span>{startPending ? "データを読み込んでいます…" : `${selectedModeLabel}を60秒練習する`}</span>
              <kbd>Enter</kbd>
            </button>
            <p>
              {selectedModeLabel}を選択中 <i aria-hidden="true" /> 記録は端末内に保存
            </p>
          </div>
          {startError ? (
            <p className={styles.notice} role="alert">
              {startError}
            </p>
          ) : null}
        </section>
      </section>

      <div className={styles.support}>
        <aside className={styles.progress} aria-label="トレーニング進捗">
          <header className={styles.progressHeader}>
            <div>
              <span className={styles.progressKicker}>YOUR PROGRESS</span>
              <h2 aria-live="polite">{latest ? `${selectedModeLabel}の前回記録` : `${selectedModeLabel}を始めよう`}</h2>
            </div>
            {history.length > 0 ? (
              <button data-focus-key="home-history" type="button" onClick={onShowHistory}>
                すべて見る <span aria-hidden="true">→</span>
              </button>
            ) : null}
          </header>

          {latest ? (
            <>
              <div className={styles.progressPrimary}>
                <span>LAST WPM</span>
                <strong>{latest.metrics.wpm}</strong>
                <small>前回の記録</small>
              </div>
              <div className={styles.progressMetrics}>
                <div>
                  <span>精度</span>
                  <strong>{latest.metrics.accuracy}%</strong>
                </div>
                <div>
                  <span>ベストスコア</span>
                  <strong>{best?.score.toLocaleString("ja-JP") ?? "—"}</strong>
                </div>
                <div>
                  <span>最近の記録</span>
                  <strong>{selectedModeHistory.length}</strong>
                </div>
              </div>
            </>
          ) : (
            <ol className={styles.onboardingSteps}>
              <li>
                <span>01</span>
                <strong>モードを選ぶ</strong>
              </li>
              <li>
                <span>02</span>
                <strong>60秒だけ集中</strong>
              </li>
              <li>
                <span>03</span>
                <strong>結果から1つ改善</strong>
              </li>
            </ol>
          )}

          <div className={styles.progressInsight}>
            <span>NEXT FOCUS</span>
            <p>{nextFocus}</p>
          </div>
          <p className={styles.privacyNote}>
            <span aria-hidden="true">●</span> 集計は端末内だけ。入力内容は保存しません。
          </p>
        </aside>

        <section className={styles.resources} aria-labelledby="resource-title">
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionIndex}>REFERENCE</span>
              <h2 id="resource-title">言葉を見てから練習</h2>
            </div>
            <span>端末内で検索</span>
          </div>
          <div className={styles.resourceGrid}>
            <Link className={styles.resourceItem} href="/takken">
              <span>宅建試験対策</span>
              <small>10問演習・本番模試</small>
              <i aria-hidden="true">→</i>
            </Link>
            <button
              className={styles.resourceItem}
              data-focus-key="home-playbook"
              type="button"
              onClick={onShowPlaybook}
            >
              <span>コンサル実務辞典</span>
              <small>327語</small>
              <i aria-hidden="true">→</i>
            </button>
            <button
              className={styles.resourceItem}
              data-focus-key="home-takken"
              type="button"
              onClick={onShowTakkenGlossary}
            >
              <span>宅建用語集</span>
              <small>446語</small>
              <i aria-hidden="true">→</i>
            </button>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
