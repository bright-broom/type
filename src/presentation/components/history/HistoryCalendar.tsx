import { useMemo, useState } from "react";
import styles from "./HistoryCalendar.module.css";
import { localDateKey, type DailyScore } from "../../../domain/analytics/daily-score-calendar.ts";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;
const MONTH_FORMATTER = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long" });
const SCORE_FORMATTER = new Intl.NumberFormat("ja-JP");
const COMPACT_SCORE_FORMATTER = new Intl.NumberFormat("ja-JP", { notation: "compact", maximumFractionDigits: 1 });

type HistoryCalendarProps = {
  dailyScores: ReadonlyArray<DailyScore>;
  visibleMonth: Date;
  selectedDateKey: string | null;
  onChangeMonth: (month: Date) => void;
  onSelectDate: (dateKey: string | null) => void;
};

export function HistoryCalendar({
  dailyScores,
  visibleMonth,
  selectedDateKey,
  onChangeMonth,
  onSelectDate,
}: HistoryCalendarProps) {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const [todayKey] = useState(() => localDateKey(Date.now()));
  const scoresByDate = useMemo(
    () =>
      new Map(
        dailyScores
          .filter((score) => score.dateKey.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`))
          .map((score) => [score.dateKey, score]),
      ),
    [dailyScores, month, year],
  );
  const leadingDays = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((leadingDays + daysInMonth) / WEEKDAYS.length) * WEEKDAYS.length;

  const moveMonth = (offset: number) => {
    onChangeMonth(new Date(year, month + offset, 1));
    onSelectDate(null);
  };

  return (
    <section className={styles.calendar} aria-labelledby="history-calendar-title">
      <header className={styles.heading}>
        <div>
          <h2 id="history-calendar-title">日々のスコア</h2>
          <p>数字はその日の最高スコア。日付を押すと、その日の練習だけに絞り込めます。</p>
        </div>
        <div className={styles.navigation} aria-label="表示する月">
          <button type="button" onClick={() => moveMonth(-1)} aria-label="前の月">
            ←
          </button>
          <strong aria-live="polite">{MONTH_FORMATTER.format(visibleMonth)}</strong>
          <button type="button" onClick={() => moveMonth(1)} aria-label="次の月">
            →
          </button>
          <button
            className={styles.today}
            type="button"
            onClick={() => {
              const today = new Date();
              onChangeMonth(new Date(today.getFullYear(), today.getMonth(), 1));
              onSelectDate(null);
            }}
          >
            今月へ
          </button>
        </div>
      </header>

      <div className={styles.grid} role="group" aria-label={`${MONTH_FORMATTER.format(visibleMonth)}のスコア`}>
        {WEEKDAYS.map((weekday) => (
          <span className={styles.weekday} aria-hidden="true" key={weekday}>
            {weekday}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = index - leadingDays + 1;
          if (day < 1 || day > daysInMonth) {
            return <span className={`${styles.day} ${styles.empty}`} aria-hidden="true" key={index} />;
          }
          const dateKey = localDateKey(new Date(year, month, day).getTime()) as string;
          const dailyScore = scoresByDate.get(dateKey);
          const isSelected = selectedDateKey === dateKey;
          return (
            <button
              className={styles.day}
              data-today={dateKey === todayKey || undefined}
              data-has-score={Boolean(dailyScore) || undefined}
              aria-pressed={isSelected}
              disabled={!dailyScore}
              type="button"
              key={dateKey}
              onClick={() => onSelectDate(isSelected ? null : dateKey)}
            >
              {/* Visible text stays inside the accessible name (WCAG 2.5.3). */}
              <span>
                <span className="a11y-only">{month + 1}月</span>
                {day}
                <span className="a11y-only">日</span>
              </span>
              {dailyScore ? (
                <strong title={`最高スコア ${SCORE_FORMATTER.format(dailyScore.bestScore)}`}>
                  <span className="a11y-only">最高スコア</span>
                  {COMPACT_SCORE_FORMATTER.format(dailyScore.bestScore)}
                  <small>{dailyScore.sessionCount}回</small>
                </strong>
              ) : (
                <span className="a11y-only">記録なし</span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
