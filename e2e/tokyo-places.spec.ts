import { expect, test } from "@playwright/test";

test("Tokyo place mode lazy-loads and starts a typable session", async ({ page }) => {
  await page.goto("/");
  const tokyoMode = page.getByRole("radio", { name: /東京地名/ });
  await page.locator("label[data-mode-option]").filter({ hasText: "東京地名" }).click();
  await expect(tokyoMode).toBeChecked();
  await page.getByRole("button", { name: /東京地名を60秒練習する/ }).click();

  await expect(page.locator(".prompt-description")).toContainText(/鉄道駅|河川|都市公園|山|島|市区町村|行政名/);
  const input = await page.locator(".roman-line").getAttribute("aria-label");
  expect(input).toMatch(/^入力: .+/);
  const remaining = (await page.locator(".roman-remaining").textContent()) ?? "";
  await page.keyboard.type(remaining[0] ?? "");
  await expect(page.locator(".roman-typed")).not.toHaveText("");
});

test("starting another mode while place names load is not taken over when they arrive", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  let releaseChunks = () => {};
  const chunksReleased = new Promise<void>((resolve) => {
    releaseChunks = resolve;
  });
  // Only lazily requested chunks are held: everything the home screen needs has loaded.
  await page.route("**/_next/static/chunks/**", async (route) => {
    await chunksReleased;
    await route.continue();
  });

  await page.locator("label[data-mode-option]").filter({ hasText: "東京地名" }).click();
  await page.getByRole("button", { name: /東京地名を60秒練習する/ }).click();
  await expect(page.getByRole("button", { name: "データを読み込んでいます…" })).toBeDisabled();

  await page.locator("label[data-mode-option]").filter({ hasText: "日本語" }).click();
  await page.getByRole("button", { name: "日本語を60秒練習する" }).click();
  releaseChunks();
  await page.clock.fastForward(4_000);

  await expect(page.locator(".roman-line")).toBeVisible();
  await page.waitForTimeout(500);
  // Japanese prompts carry no description; every Tokyo prompt names its category in one.
  await expect(page.locator(".prompt-description")).toHaveCount(0);
});
