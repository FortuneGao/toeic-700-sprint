import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("ships the TOEIC learning experience", async () => {
  const [page, content, layout] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/content.ts", root), "utf8"),
    readFile(new URL("app/layout.tsx", root), "utf8"),
  ]);
  assert.match(page, /180 天計畫/);
  assert.match(page, /speechSynthesis/);
  assert.match(page, /分類練習/);
  assert.match(page, /模擬測驗/);
  assert.match(content, /export const vocabulary/);
  assert.match(content, /expandedVocabulary/);
  const generated = await readFile(new URL("app/vocabulary.generated.ts", root), "utf8");
  assert.equal((generated.match(/"word":/g) ?? []).length, 2878);
  assert.match(page, /3,000|toLocaleString/);
  assert.match(page, /vocabPageSize=48/);
  assert.match(page, /phonetic/);
  assert.match(content, /export const questions/);
  assert.match(content, /makePlan/);
  assert.match(layout, /TOEIC 700 Sprint/);
  assert.doesNotMatch(page + layout, /codex-preview|SkeletonPreview/);
});
