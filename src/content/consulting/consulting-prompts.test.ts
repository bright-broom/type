import assert from "node:assert/strict";
import test from "node:test";
import { CONSULTING_PROMPTS, dropSheetPreamble } from "./consulting-prompts.ts";

test("consulting practice starts at the first dictionary term, not the sheet banner", () => {
  assert.equal(CONSULTING_PROMPTS[0]?.displayText, "Engagement");
  assert.ok(CONSULTING_PROMPTS.every((prompt) => prompt.displayText !== "ID"));
  assert.ok(CONSULTING_PROMPTS.every((prompt) => !prompt.displayText.includes("収録語数")));
});

test("a catalogue without a header row is returned unchanged", () => {
  const prompts = [{ id: "a", displayText: "Term", reading: "term", category: "consulting", difficulty: 1 }] as const;
  assert.deepEqual(dropSheetPreamble(prompts), prompts);
});
