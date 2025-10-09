function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function estimateReadability(text) {
  const sentences = text.split(/[.!?]+/).filter(Boolean);
  if (!sentences.length) return 0;
  const words = countWords(text);
  const avgSentenceLength = words / sentences.length;
  const score = Math.max(30, Math.min(90, 100 - avgSentenceLength * 2));
  return Math.round(score);
}

function detectPassiveSentences(text) {
  const regex = /(được|bị)\s+\w+/gi;
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function keywordCoverage(text, keywords) {
  const total = keywords.length;
  if (!total) return 0;
  const lower = text.toLowerCase();
  const matched = keywords.filter((kw) => lower.includes(kw.toLowerCase())).length;
  return Math.round((matched / total) * 100);
}

function buildAuditSummary(text, keywords) {
  const words = countWords(text);
  const readability = estimateReadability(text);
  const passive = detectPassiveSentences(text);
  const coverage = keywordCoverage(text, keywords);
  const h2 = (text.match(/\n## /g) || []).length;
  const h3 = (text.match(/\n### /g) || []).length;
  return {
    words,
    readability,
    passive,
    coverage,
    headings: { h2, h3 },
  };
}

window.AuditRules = {
  countWords,
  estimateReadability,
  detectPassiveSentences,
  keywordCoverage,
  buildAuditSummary,
};
