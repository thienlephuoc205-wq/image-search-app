const DEFAULT_SERPAPI_KEY = ""; // Nhap API key neu muon dat mac dinh
const API_ENDPOINT = "https://serpapi.com/search.json";
const RESULTS_PER_PAGE = 10;
const MAX_PAGES = 10; // 10 trang dau tien => 100 ket qua

const form = document.getElementById("rank-form");
const addRowButton = document.getElementById("add-row");
const rowsContainer = document.getElementById("input-rows");
const resultsSection = document.getElementById("results-section");
const resultsBody = document.getElementById("results-body");
const resultsActions = document.getElementById("results-actions");
const copyResultsButton = document.getElementById("copy-results");
const downloadCsvButton = document.getElementById("download-csv");
const statusElement = document.getElementById("status");
const apiKeyInput = document.getElementById("api-key");
const aggregatedResults = [];

addRowButton.addEventListener("click", () => {
  addRow();
  focusLastRow();
});

rowsContainer.addEventListener("paste", handleBulkPaste);

copyResultsButton?.addEventListener("click", copyResultsToClipboard);
downloadCsvButton?.addEventListener("click", downloadResultsAsCsv);

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const apiKey = (apiKeyInput.value || DEFAULT_SERPAPI_KEY).trim();
  if (!apiKey) {
    showMessage("Vui long nhap API key cua SerpApi truoc khi kiem tra.", "error");
    return;
  }

  const entries = collectEntries();
  if (entries.length === 0) {
    showMessage("Vui long nhap it nhat mot dong keyword + domain hop le.", "error");
    return;
  }

  showMessage("Dang xu ly...", "info");
  resetResults();
  resultsSection.hidden = false;
  setFormDisabled(true);

  try {
    for (const entry of entries) {
      updateStatus(`Dang kiem tra "${entry.keyword}"...`);
      const result = await checkRanking(entry.keyword, entry.domain, apiKey);
      appendResultRow({ ...entry, ...result });
    }
    showMessage("Hoan tat viec kiem tra thu hang.", "success");
  } catch (error) {
    console.error(error);
    const reason = error instanceof Error ? error.message : "Loi khong xac dinh";
    showMessage(`Khong the hoan thanh yeu cau: ${reason}`, "error");
  } finally {
    setFormDisabled(false);
    updateStatus("");
  }
});

function collectEntries() {
  const rows = Array.from(rowsContainer.querySelectorAll("tr"));
  return rows
    .map((row) => {
      const keywordInput = row.querySelector(".keyword-input");
      const domainInput = row.querySelector(".domain-input");
      const keyword = keywordInput?.value.trim() ?? "";
      const domain = domainInput?.value.trim() ?? "";
      return keyword && domain ? { keyword, domain } : null;
    })
    .filter(Boolean);
}

async function checkRanking(keyword, domain, apiKey) {
  const normalizedDomain = normalizeDomain(domain);
  let bestRank = Number.POSITIVE_INFINITY;
  let bestUrl = "";

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const start = page * RESULTS_PER_PAGE;
    const data = await fetchSerpResults(keyword, apiKey, start);
    const organicResults = Array.isArray(data.organic_results) ? data.organic_results : [];

    organicResults.forEach((item, index) => {
      const link = item.link || item.cached_page_link;
      if (!link) {
        return;
      }
      const resultDomain = extractDomain(link);
      if (!isDomainMatch(resultDomain, normalizedDomain)) {
        return;
      }

      const position = Number.isFinite(item.position)
        ? Number(item.position)
        : start + index + 1;

      if (position < bestRank) {
        bestRank = position;
        bestUrl = link;
      }
    });

    if (bestRank === 1) {
      break;
    }

    const hasNextPage = Boolean(data.serpapi_pagination?.next);
    if (!hasNextPage && organicResults.length < RESULTS_PER_PAGE) {
      break;
    }
  }

  if (!Number.isFinite(bestRank)) {
    return { rank: 100, url: "" };
  }

  return { rank: Math.min(bestRank, 100), url: bestUrl };
}

async function fetchSerpResults(keyword, apiKey, start) {
  const url = new URL(API_ENDPOINT);
  url.searchParams.set("engine", "google");
  url.searchParams.set("q", keyword);
  url.searchParams.set("start", String(start));
  url.searchParams.set("num", String(RESULTS_PER_PAGE));
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("no_cache", "true");

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    const message = data.error || `Yeu cau that bai (HTTP ${response.status})`;
    throw new Error(message);
  }

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

function addRow(keyword = "", domain = "") {
  const row = document.createElement("tr");
  row.className = "input-row";

  const indexCell = document.createElement("td");
  indexCell.className = "index-cell";
  row.appendChild(indexCell);

  const keywordCell = document.createElement("td");
  const keywordInput = document.createElement("input");
  keywordInput.type = "text";
  keywordInput.placeholder = "VD: mua xe may";
  keywordInput.className = "keyword-input";
  keywordInput.value = keyword;
  keywordCell.appendChild(keywordInput);
  row.appendChild(keywordCell);

  const domainCell = document.createElement("td");
  const domainInput = document.createElement("input");
  domainInput.type = "text";
  domainInput.placeholder = "VD: example.com";
  domainInput.className = "domain-input";
  domainInput.value = domain;
  domainCell.appendChild(domainInput);
  row.appendChild(domainCell);

  const actionsCell = document.createElement("td");
  actionsCell.className = "actions-col";
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "remove-row";
  removeButton.textContent = "Xoa";
  removeButton.addEventListener("click", () => {
    if (rowsContainer.children.length === 1) {
      keywordInput.value = "";
      domainInput.value = "";
      keywordInput.focus();
      return;
    }
    row.remove();
    updateRowNumbers();
  });
  actionsCell.appendChild(removeButton);
  row.appendChild(actionsCell);

  rowsContainer.appendChild(row);
  updateRowNumbers();
}

function ensureRowCount(count) {
  while (rowsContainer.children.length < count) {
    addRow();
  }
}

function updateRowNumbers() {
  const rows = Array.from(rowsContainer.querySelectorAll("tr"));
  rows.forEach((row, index) => {
    const cell = row.querySelector(".index-cell");
    if (cell) {
      cell.textContent = String(index + 1);
    }
  });
}

function focusLastRow() {
  const lastRow = rowsContainer.querySelector("tr:last-child .keyword-input");
  lastRow?.focus();
}

function appendResultRow({ keyword, domain, rank, url }) {
  const row = document.createElement("tr");

  aggregatedResults.push({ keyword, domain, rank, url });

  const keywordCell = document.createElement("td");
  keywordCell.textContent = keyword;
  row.appendChild(keywordCell);

  const domainCell = document.createElement("td");
  domainCell.textContent = domain;
  row.appendChild(domainCell);

  const rankCell = document.createElement("td");
  rankCell.textContent = String(rank);
  row.appendChild(rankCell);

  const urlCell = document.createElement("td");
  if (url) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = url;
    urlCell.appendChild(link);
  } else {
    urlCell.textContent = "Khong tim thay trong top 100";
  }
  row.appendChild(urlCell);

  resultsBody.appendChild(row);
  updateResultsActionsVisibility();
}

function setFormDisabled(disabled) {
  form.querySelectorAll("input, button").forEach((element) => {
    element.disabled = disabled;
  });
}

function showMessage(text, level = "info") {
  statusElement.dataset.base = text;
  statusElement.dataset.detail = "";
  statusElement.textContent = text;
  statusElement.className = `message ${level}`.trim();
}

function updateStatus(text) {
  const base = statusElement.dataset.base || "";
  statusElement.dataset.detail = text || "";
  const composed = composeStatus(base, statusElement.dataset.detail);
  statusElement.textContent = composed;
}

function composeStatus(base, detail) {
  const trimmedBase = base.trim();
  const trimmedDetail = detail.trim();
  if (trimmedBase && trimmedDetail) {
    return `${trimmedBase} ${trimmedDetail}`;
  }
  if (trimmedDetail) {
    return trimmedDetail;
  }
  return trimmedBase;
}

function normalizeDomain(value) {
  if (!value) {
    return "";
  }
  let domain = value.trim().toLowerCase();
  if (!domain) {
    return "";
  }
  if (domain.startsWith("http://") || domain.startsWith("https://")) {
    try {
      domain = new URL(domain).hostname;
    } catch (error) {
      // giu nguyen neu URL khong hop le
    }
  }
  domain = domain.replace(/^www\./, "");
  return domain;
}

function extractDomain(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.replace(/^www\./, "");
  } catch (error) {
    return "";
  }
}

function isDomainMatch(resultDomain, targetDomain) {
  if (!resultDomain || !targetDomain) {
    return false;
  }
  return (
    resultDomain === targetDomain ||
    resultDomain.endsWith(`.${targetDomain}`)
  );
}

if (DEFAULT_SERPAPI_KEY) {
  apiKeyInput.value = DEFAULT_SERPAPI_KEY;
}

// Khoi tao voi 1 dong mac dinh
addRow();

function handleBulkPaste(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  const isKeywordInput = target.classList.contains("keyword-input");
  const isDomainInput = target.classList.contains("domain-input");

  if (!isKeywordInput && !isDomainInput) {
    return;
  }

  const clipboardData = event.clipboardData?.getData("text");
  if (!clipboardData) {
    return;
  }

  const normalizedText = clipboardData.replace(/\r\n?/g, "\n");
  if (!normalizedText.includes("\n")) {
    return;
  }

  event.preventDefault();

  const lines = normalizedText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return;
  }

  const allRows = Array.from(rowsContainer.querySelectorAll("tr"));
  const currentRow = target.closest("tr");
  const startIndex = Math.max(allRows.indexOf(currentRow), 0);

  ensureRowCount(startIndex + lines.length);

  lines.forEach((line, offset) => {
    const row = rowsContainer.querySelectorAll("tr")[startIndex + offset];
    if (!row) {
      return;
    }

    const keywordInput = row.querySelector(".keyword-input");
    const domainInput = row.querySelector(".domain-input");
    const { keyword, domain } = parseBulkLine(line, isDomainInput);

    if (keywordInput && keyword) {
      keywordInput.value = keyword;
    }

    if (domainInput && domain) {
      domainInput.value = domain;
    }
  });

  updateRowNumbers();
}

function parseBulkLine(line, preferDomain = false) {
  const trimmed = line.trim();
  if (!trimmed) {
    return { keyword: "", domain: "" };
  }

  if (trimmed.includes("\t")) {
    const [keyword = "", domain = ""] = trimmed.split("\t").map((part) => part.trim());
    return { keyword, domain };
  }

  const separators = [",", ";", "|"];
  for (const separator of separators) {
    const index = trimmed.indexOf(separator);
    if (index !== -1) {
      const keyword = trimmed.slice(0, index).trim();
      const domain = trimmed.slice(index + 1).trim();
      return { keyword, domain };
    }
  }

  if (preferDomain) {
    return { keyword: "", domain: trimmed };
  }

  return { keyword: trimmed, domain: "" };
}

function resetResults() {
  resultsBody.innerHTML = "";
  aggregatedResults.length = 0;
  updateResultsActionsVisibility();
}

function updateResultsActionsVisibility() {
  if (resultsActions) {
    resultsActions.hidden = aggregatedResults.length === 0;
  }
}

async function copyResultsToClipboard() {
  if (!aggregatedResults.length) {
    return;
  }

  if (!navigator.clipboard) {
    showMessage("Trinh duyet khong ho tro sao chep tu dong.", "error");
    return;
  }

  const header = ["Keyword", "Domain", "Thu hang", "URL"];
  const rows = aggregatedResults.map((item) => [item.keyword, item.domain, item.rank, item.url]);
  const tsv = [header, ...rows]
    .map((columns) => columns.map((column) => String(column ?? "")).join("\t"))
    .join("\n");

  try {
    await navigator.clipboard.writeText(tsv);
    showMessage("Da sao chep bang ket qua vao bo nho tam.", "success");
  } catch (error) {
    console.error(error);
    showMessage("Khong the sao chep bang ket qua.", "error");
  }
}

function downloadResultsAsCsv() {
  if (!aggregatedResults.length) {
    return;
  }

  const header = ["Keyword", "Domain", "Thu hang", "URL"];
  const rows = aggregatedResults.map((item) => [item.keyword, item.domain, item.rank, item.url]);
  const csvContent = [header, ...rows]
    .map((columns) => columns.map(escapeCsvValue).join(","))
    .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const blobUrl = URL.createObjectURL(blob);

  const tempLink = document.createElement("a");
  tempLink.href = blobUrl;
  tempLink.download = `serp-rank-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
  tempLink.style.display = "none";
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);

  URL.revokeObjectURL(blobUrl);
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}
