import type { SessionTrainingSet } from "../../../application/session/session-types.ts";
import type { TrainingSet } from "../../../domain/prompts/prompt-types.ts";
import { createTypingState, getTypingGuide } from "../../../domain/typing/typing-matcher.ts";

export type PracticeMode = {
  id: TrainingSet;
  /** Short tab label. */
  label: string;
  /** Name used in sentences, e.g. "コンサル用語を60秒練習する". */
  name: string;
  detail: string;
  /** A representative prompt shown on the home sheet before the session starts. */
  sample: { text: string; reading: string };
};

export const PRACTICE_MODES: ReadonlyArray<PracticeMode> = [
  {
    id: "japanese",
    label: "日本語",
    name: "日本語",
    detail: "短い言葉から日常の一文まで。最初はここから。",
    sample: { text: "今日はいい天気です", reading: "きょうはいいてんきです" },
  },
  {
    id: "consulting",
    label: "コンサル",
    name: "コンサル用語",
    detail: "戦略・業務・ITの実務用語。英語の綴りもそのまま打ちます。",
    sample: { text: "Engagement", reading: "engagement" },
  },
  {
    id: "takken",
    label: "宅建",
    name: "宅建用語",
    detail: "令和8年度試験に向けた用語446語。",
    sample: { text: "共用部分", reading: "きょうようぶぶん" },
  },
  {
    id: "git",
    label: "Git",
    name: "Gitコマンド",
    detail: "Git公式ドキュメントのコマンド名。",
    sample: { text: "git rebase", reading: "git rebase" },
  },
  {
    id: "tokyo",
    label: "東京地名",
    name: "東京地名",
    detail: "駅・川・公園・島など、都内の地名7,254件。",
    sample: { text: "下北沢駅", reading: "しもきたざわえき" },
  },
];

const RETIRED_NAME = "終了したモード";

export function practiceModeName(trainingSet: SessionTrainingSet): string {
  return PRACTICE_MODES.find((mode) => mode.id === trainingSet)?.name ?? RETIRED_NAME;
}

export function practiceMode(trainingSet: TrainingSet): PracticeMode {
  return PRACTICE_MODES.find((mode) => mode.id === trainingSet) ?? (PRACTICE_MODES[0] as PracticeMode);
}

/** The romaji a player would type for the sample, using the same engine as play. */
export function sampleRomaji(mode: PracticeMode): string {
  return getTypingGuide(createTypingState(mode.sample.reading)).full;
}
