const DEFAULT_SERPAPI_KEY = ""; // Nhap API key neu muon dat mac dinh
const API_ENDPOINT = "https://serpapi.com/search.json";
const RESULTS_PER_PAGE = 10;
const MAX_PAGES = 10; // 10 trang dau tien => 100 ket qua

const form = document.getElementById("rank-form");
const addRowButton = document.getElementById("add-row");
const rowsContainer = document.getElementById("input-rows");
const resultsSection = document.getElementById("results-section");
const resultsBody = document.getElementById("results-body");
const statusElement = document.getElementById("status");
const apiKeyInput = document.getElementById("api-key");

addRowButton.addEventListener("click", () => {
  addRow();
  focusLastRow();
});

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
  resultsBody.innerHTML = "";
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
