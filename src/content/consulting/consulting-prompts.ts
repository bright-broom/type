import consultingPromptsJson from "../generated/consulting-prompts.json" with { type: "json" };
import type { TypingPrompt } from "../../domain/prompts/prompt-types.ts";

/** The dictionary sheet's column header row; everything above it is the sheet's title banner. */
const HEADER_ROW_TEXT = "ID";

/**
 * Older imports captured the sheet's banner rows and the column header as
 * prompts, so players were shown a whole sentence while typing "416 filter".
 * The importer now starts after the header; this guard keeps any artifact
 * generated before that fix from reaching play.
 */
export function dropSheetPreamble(prompts: ReadonlyArray<TypingPrompt>): ReadonlyArray<TypingPrompt> {
  const header = prompts.findIndex((prompt) => prompt.displayText === HEADER_ROW_TEXT);
  return header === -1 ? prompts : prompts.slice(header + 1);
}

export const CONSULTING_PROMPTS = dropSheetPreamble(consultingPromptsJson as ReadonlyArray<TypingPrompt>);
