import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { Converter } from "opencc-js";

const sourcePath = process.argv[2];
const sentencePath = process.argv[3];
if (!sourcePath || !fs.existsSync(sourcePath)) {
  throw new Error("Usage: node scripts/generate-vocabulary.mjs PATH_TO_ECDICT_CSV");
}

const projectRoot = process.cwd();
const contentPath = path.join(projectRoot, "app", "content.ts");
const outputPath = path.join(projectRoot, "app", "vocabulary.generated.ts");
const contentSource = fs.readFileSync(contentPath, "utf8");
const curatedBlock = contentSource.match(/const rawVocabulary = \[([\s\S]*?)\] as const;/)?.[1] ?? "";
const curatedWords = new Set(
  [...curatedBlock.matchAll(/\[\s*"([a-z][a-z-]*)"/gi)].map((match) => match[1].toLowerCase()),
);

const rows = parse(fs.readFileSync(sourcePath), {
  bom: true,
  columns: true,
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true,
  skip_records_with_error: true,
});
const toTaiwanTraditional = Converter({ from: "cn", to: "twp" });

const blocked = new Set(["damn", "hell", "porn", "porno", "sex", "sexual", "sexy", "slut", "whore", "suicide", "murder", "cocaine", "heroin"]);
const getPos = (translation, definition) => {
  const source = `${translation ?? ""} ${definition ?? ""}`.trim().toLowerCase();
  if (/^(vt\.|vt\b)/.test(source)) return "vt.";
  if (/^(vi\.|vi\b)/.test(source)) return "vi.";
  if (/^(v\.|v\b)/.test(source)) return "v.";
  if (/^(n\.|n\b)/.test(source)) return "n.";
  if (/^(a\.|adj\.|a\b)/.test(source)) return "adj.";
  if (/^(ad\.|adv\.|r\.|adv\b)/.test(source)) return "adv.";
  return "";
};
const cleanTranslation = (value) => {
  const first = String(value ?? "").split("\\n").find((line) => line.trim() && !/^\[[^\]]+\]\s*$/.test(line)) ?? "";
  const withoutMeta = first
    .replace(/\[[^\]]+\]/g, "")
    .replace(/^(?:n|vt|vi|v|a|ad|adj|adv|r)\.\s*/i, "")
    .replace(/\.{3}/g, "…")
    .replace(/\s+/g, " ")
    .trim();
  const concise = withoutMeta.split(/[,，;]/).filter(Boolean).slice(0, 3).join("；");
  return toTaiwanTraditional(concise).replace(/裏/g, "裡");
};
const exampleFor = (word) => {
  return `You may encounter the word “${word}” in reports and workplace conversations.`;
};
const categoryFor = (pos, rank, collins) => {
  if (rank <= 1800 || collins >= 4) return "核心高頻";
  if (pos === "n.") return "名詞";
  if (["v.", "vt.", "vi."].includes(pos)) return "動詞";
  if (pos === "adj.") return "形容詞";
  if (pos === "adv.") return "副詞";
  return "進階字彙";
};

const candidates = rows
  .map((row) => {
    const word = String(row.word ?? "").toLowerCase().trim();
    const pos = getPos(row.translation, row.definition);
    const zh = cleanTranslation(row.translation);
    const rank = Math.min(Number(row.frq) || 999999, Number(row.bnc) || 999999);
    const collins = Number(row.collins) || 0;
    const exam = /(?:^| )(?:gk|cet4|cet6|ky|toefl|ielts)(?: |$)/.test(row.tag ?? "");
    const oxford = Number(row.oxford) === 1;
    return { word, pos, zh, rank, collins, exam, oxford, phonetic: String(row.phonetic ?? "").trim() };
  })
  .filter((item) =>
    /^[a-z]{3,18}$/.test(item.word) &&
    item.pos && item.zh && item.zh.length <= 90 &&
    !curatedWords.has(item.word) && !blocked.has(item.word) &&
    (item.oxford || item.collins >= 2 || item.exam || item.rank < 9000)
  )
  .sort((a, b) =>
    Number(b.oxford) - Number(a.oxford) ||
    b.collins - a.collins ||
    Number(b.exam) - Number(a.exam) ||
    a.rank - b.rank ||
    a.word.localeCompare(b.word)
  );

const needed = 3000 - curatedWords.size;
const seen = new Set();
const selected = [];
for (const item of candidates) {
  if (seen.has(item.word)) continue;
  seen.add(item.word);
  selected.push({
    word: item.word,
    pos: item.pos,
    zh: item.zh,
    tag: categoryFor(item.pos, item.rank, item.collins),
    phonetic: item.phonetic || undefined,
  });
  if (selected.length === needed) break;
}
if (selected.length !== needed) throw new Error(`Only selected ${selected.length} of ${needed} required entries.`);

const selectedByWord = new Map(selected.map((item) => [item.word, item]));
const exampleScores = new Map();
if (sentencePath && fs.existsSync(sentencePath)) {
  const workplaceTerms = /\b(?:office|company|manager|customer|meeting|report|business|employee|project|service|order|schedule|work|team|store|train|hotel|airport|contract|budget|market)\b/gi;
  const unsuitableTopics = /\b(?:tom|mary|kabyl\w*|god|jesus|sin|war|kill\w*|murder\w*|gun|weapon|nazi\w*|politic\w*|independence|christmas|google|facebook|covid|sex\w*|pregnan\w*|drunk|alcohol|sack|morphine|cocaine|heroin|abuse\w*|violence|suicide|curse|taxpayer|democra\w*|president|government|military|religio\w*)\b/i;
  for (const line of fs.readFileSync(sentencePath, "utf8").split(/\r?\n/)) {
    const sentence = line.split("\t")[2]?.trim();
    const sentenceWithoutFirstWord = sentence?.replace(/^[A-Z][a-z]+\s+/, "") ?? "";
    if (!sentence || sentence.length < 24 || sentence.length > 150 || /https?:|[@#$%^*_{}<>]|["“”]/.test(sentence) || unsuitableTopics.test(sentence) || /\b[A-Z][a-z]{2,}\b/.test(sentenceWithoutFirstWord)) continue;
    const tokens = sentence.toLowerCase().match(/[a-z]+/g) ?? [];
    if (tokens.length < 5 || tokens.length > 20 || tokens.some((token) => blocked.has(token))) continue;
    const matched = new Set(tokens.filter((token) => selectedByWord.has(token)));
    if (!matched.size) continue;
    const workplaceHits = (sentence.match(workplaceTerms) ?? []).length;
    const score = workplaceHits * 10 - Math.abs(tokens.length - 11) - (/[;:()]/.test(sentence) ? 2 : 0);
    for (const word of matched) {
      if (score > (exampleScores.get(word)?.score ?? -Infinity)) exampleScores.set(word, { score, sentence });
    }
  }
}
for (const item of selected) item.example = exampleScores.get(item.word)?.sentence ?? exampleFor(item.word);

const output = `// Generated from ECDICT (MIT) by scripts/generate-vocabulary.mjs.\n` +
  `// Do not edit manually; see THIRD_PARTY_NOTICES.md.\n` +
  `import type { Vocab } from "./content";\n\n` +
  `export const expandedVocabulary: Vocab[] = ${JSON.stringify(selected, null, 2)};\n`;
fs.writeFileSync(outputPath, output, "utf8");
console.log(JSON.stringify({ curated: curatedWords.size, generated: selected.length, corpusExamples: exampleScores.size, total: curatedWords.size + selected.length }));
