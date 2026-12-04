import type { CompletedSession } from "../../application/session/session-types.ts";
import {
  addDailyScore,
  normalizeDailyScores,
  summarizeDailyScores,
  type DailyScore,
} from "../../domain/analytics/daily-score-calendar.ts";

/**
 * Daily summaries live under their own key, not inside `typeloop:data`.
 *
 * Builds released before the calendar rewrite that envelope with only the fields
 * they know. A tab still running such a build (or a rollback) would otherwise
 * drop every day older than the 50 retained sessions, permanently.
 */
export const DAILY_SCORES_KEY = "typeloop:daily-scores";
const DAILY_SCORES_VERSION = 1;
/** Ten years of calendar days; the summary is a few dozen bytes per day. */
const MAX_DAILY_SCORE_DAYS = 3_660;

/** Reads stored summaries, or backfills them from retained sessions on first use. */
export function readDailyScores(retainedSessions: ReadonlyArray<CompletedSession>): DailyScore[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DAILY_SCORES_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : null;
    if (stored && typeof stored === "object" && Array.isArray((stored as { days?: unknown }).days)) {
      return normalizeDailyScores((stored as { days: unknown[] }).days);
    }
  } catch {
    // A corrupt entry is rebuilt from the sessions that are still available.
  }
  return summarizeDailyScores(retainedSessions);
}

export function recordDailyScore(retainedSessions: ReadonlyArray<CompletedSession>, session: CompletedSession): void {
  if (typeof window === "undefined") return;
  const days = addDailyScore(readDailyScores(retainedSessions), session).slice(0, MAX_DAILY_SCORE_DAYS);
  try {
    window.localStorage.setItem(DAILY_SCORES_KEY, JSON.stringify({ version: DAILY_SCORES_VERSION, days }));
  } catch {
    // Persistence is best-effort. A full or disabled store must not stop play.
  }
}
