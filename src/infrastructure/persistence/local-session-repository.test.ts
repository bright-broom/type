import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { CompletedSession } from "../../application/session/session-types.ts";
import type { TrainingSet } from "../../domain/prompts/prompt-types.ts";
import { DAILY_SCORES_KEY } from "./local-daily-score-store.ts";
import { LocalSessionRepository, STORAGE_KEY } from "./local-session-repository.ts";

class MemoryStorage {
  values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function session(id: string, score: number, trainingSet: TrainingSet = "japanese"): CompletedSession {
  return {
    id,
    mode: "60s",
    trainingSet,
    startedAt: 0,
    endedAt: Number(id.replace(/\D/g, "")) || 1,
    prompts: [],
    keystrokes: [],
    metrics: { wpm: 0, cpm: 0, accuracy: 100, correctKeystrokes: 0, totalKeystrokes: 0, elapsedMs: 60_000 },
    score,
    completedPrompts: 0,
    maxCombo: 0,
    weakKeys: [],
  };
}

function useStorage(storage: Pick<Storage, "getItem" | "setItem">) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: storage },
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

test("recovers from corrupt persisted data", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);

  storage.values.set(STORAGE_KEY, "not-json");
  assert.deepEqual(await repository.getRecent(10), []);
  assert.deepEqual(await repository.getSettings(), { soundEnabled: true });
});

test("history written by a different envelope version is kept, not discarded", async () => {
  // This assertion used to be the opposite: any version mismatch reset the entry,
  // which would have deleted every player's history on the first envelope change.
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);

  storage.values.set(STORAGE_KEY, JSON.stringify({ version: 2, sessions: [session("old", 1)] }));
  const recovered = await repository.getRecent(10);
  assert.deepEqual(
    recovered.map((entry) => entry.id),
    ["old"],
  );
});

test("reading legacy history rewrites it without detailed typing input", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);
  const legacy = session("legacy", 10);
  legacy.prompts = [
    {
      promptId: "basic-1",
      startedAt: 1,
      input: "sensitive-typed-text",
      correctKeystrokes: 1,
      incorrectKeystrokes: 0,
    },
  ];
  legacy.keystrokes = [{ timestamp: 1, key: "s", normalizedKey: "s", correct: true, promptId: "basic-1", position: 0 }];
  storage.values.set(STORAGE_KEY, JSON.stringify({ version: 1, sessions: [legacy] }));

  const recovered = await repository.getAll();
  assert.deepEqual(recovered[0]?.prompts, []);
  assert.deepEqual(recovered[0]?.keystrokes, []);
  assert.equal(storage.values.get(STORAGE_KEY)?.includes("sensitive-typed-text"), false);
});

test("readable history survives when a privacy migration cannot be rewritten", async () => {
  const legacy = session("legacy", 10);
  const raw = JSON.stringify({
    version: 1,
    sessions: [legacy],
    settings: { soundEnabled: false },
  });
  const repository = new LocalSessionRepository();
  useStorage({
    getItem: () => raw,
    setItem: () => {
      throw new Error("quota exceeded");
    },
  });

  assert.deepEqual(
    (await repository.getAll()).map((entry) => entry.id),
    ["legacy"],
  );
  assert.deepEqual(await repository.getSettings(), { soundEnabled: false });
});

test("new sessions are persisted without detailed typing input", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);
  const detailed = session("new", 10);
  detailed.prompts = [
    {
      promptId: "basic-1",
      startedAt: 1,
      input: "sensitive-typed-text",
      correctKeystrokes: 1,
      incorrectKeystrokes: 0,
    },
  ];

  await repository.save(detailed);
  assert.equal(storage.values.get(STORAGE_KEY)?.includes("sensitive-typed-text"), false);
});

test("caps history and keeps best scores isolated by training set", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);

  for (let index = 0; index < 52; index += 1) await repository.save(session(`jp-${index}`, index));
  await repository.save(session("consulting-1", 900, "consulting"));
  await repository.save(session("takken-1", 800, "takken"));

  assert.equal((await repository.getRecent(100)).length, 50);
  assert.equal((await repository.getAll()).length, 50);
  assert.equal((await repository.getBest("japanese"))?.score, 51);
  assert.equal((await repository.getBest("consulting"))?.score, 900);
  assert.equal((await repository.getBest("takken"))?.score, 800);
  assert.deepEqual(await repository.getRecent(-1), []);
});

test("persists settings and treats unavailable storage as non-fatal", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);

  const settings = { soundEnabled: false };
  await repository.saveSettings(settings);
  assert.deepEqual(await repository.getSettings(), settings);

  useStorage({
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("full");
    },
  });
  await assert.doesNotReject(repository.save(session("safe", 1)));
  assert.deepEqual(await repository.getRecent(10), []);
});

test("daily summaries outlive the capped detailed session list", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);
  const DAY_MS = 86_400_000;
  const base = new Date(2026, 0, 1, 12).getTime();

  for (let index = 0; index < 55; index += 1) {
    await repository.save({ ...session(`d-${index}`, index), endedAt: base + index * DAY_MS });
  }
  await repository.save({ ...session("d-late", 999), endedAt: base + 54 * DAY_MS + 1_000 });

  assert.equal((await repository.getAll()).length, 50);
  const daily = await repository.getDailyScores();
  assert.equal(daily.length, 55);
  assert.deepEqual(
    daily.find((score) => score.dateKey === "2026-01-01"),
    { dateKey: "2026-01-01", day: 1, bestScore: 0, sessionCount: 1 },
  );
  const latest = daily[0];
  assert.equal(latest?.bestScore, 999);
  assert.equal(latest?.sessionCount, 2);
});

test("envelopes written before the calendar backfill daily scores from sessions", async () => {
  const storage = new MemoryStorage();
  useStorage(storage);
  const endedAt = new Date(2026, 4, 3, 9).getTime();
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 2, sessions: [{ ...session("old-1", 120), endedAt }], settings: { soundEnabled: true } }),
  );

  const daily = await new LocalSessionRepository().getDailyScores();
  assert.deepEqual(daily, [{ dateKey: "2026-05-03", day: 3, bestScore: 120, sessionCount: 1 }]);
});

test("daily summaries survive an older build rewriting the session envelope", async () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository();
  useStorage(storage);
  const base = new Date(2026, 6, 1, 12).getTime();
  const DAY_MS = 86_400_000;
  for (let index = 0; index < 3; index += 1) {
    await repository.save({ ...session(`r-${index}`, 10 + index), endedAt: base + index * DAY_MS });
  }

  // An older build keeps only the fields it knows and drops the older sessions.
  const envelope = JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}");
  storage.setItem(STORAGE_KEY, JSON.stringify({ ...envelope, sessions: envelope.sessions.slice(0, 1) }));

  assert.equal((await repository.getDailyScores()).length, 3);
  assert.ok(storage.getItem(DAILY_SCORES_KEY));
});
