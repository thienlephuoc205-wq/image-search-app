const state = {
  prompts: {},
  outline: '',
  headings: [],
  sections: [],
  nextIndex: 0,
  lastConfig: null,
  audit: null,
  internalLinks: [],
  metaSchema: null,
};

const elements = {};

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBody(body) {
  const paragraphs = body.split(/\n\s*\n/g);
  return paragraphs
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

async function loadPrompts() {
  const files = [
    'system',
    'outline',
    'section',
    'audit',
    'meta_schema',
    'internal_link',
  ];
  const entries = await Promise.all(
    files.map(async (name) => {
      const res = await fetch(`prompts/${name}.txt`);
      if (!res.ok) throw new Error(`Không tải được prompt ${name}`);
      const text = await res.text();
      return [name, text];
    })
  );
  entries.forEach(([name, text]) => {
    state.prompts[name] = text;
  });
}

function fillTemplate(template, data) {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    return data[key] !== undefined ? data[key] : '';
  });
}

function initElements() {
  elements.keywords = document.getElementById('keywords');
  elements.language = document.getElementById('language');
  elements.persona = document.getElementById('persona');
  elements.outlineInput = document.getElementById('outlineInput');
  elements.targetLength = document.getElementById('targetLength');
  elements.includeFaq = document.getElementById('includeFaq');
  elements.generateSchema = document.getElementById('generateSchema');
  elements.insertInternalLinks = document.getElementById('insertInternalLinks');
  elements.brandTerms = document.getElementById('brandTerms');
  elements.ctaSamples = document.getElementById('ctaSamples');
  elements.internalUrls = document.getElementById('internalUrls');
  elements.clientMode = document.getElementById('clientMode');
  elements.modelName = document.getElementById('modelName');
  elements.baseUrl = document.getElementById('baseUrl');
  elements.apiKey = document.getElementById('apiKey');
  elements.rememberKey = document.getElementById('rememberKey');
  elements.apiKeyLabel = document.getElementById('apiKeyLabel');
  elements.apiKeyHint = document.getElementById('apiKeyHint');

  elements.btnOutline = document.getElementById('btnOutline');
  elements.btnRegenerateOutline = document.getElementById('btnRegenerateOutline');
  elements.btnWriteSections = document.getElementById('btnWriteSections');
  elements.btnContinue = document.getElementById('btnContinue');
  elements.btnAudit = document.getElementById('btnAudit');
  elements.btnMetaSchema = document.getElementById('btnMetaSchema');
  elements.btnInternalLinks = document.getElementById('btnInternalLinks');
  elements.btnExport = document.getElementById('btnExport');
  elements.btnDownloadMarkdown = document.getElementById('btnDownloadMarkdown');
  elements.btnDownloadHtml = document.getElementById('btnDownloadHtml');

  elements.outlineDisplay = document.getElementById('outlineDisplay');
  elements.contentBlocks = document.getElementById('contentBlocks');
  elements.auditResult = document.getElementById('auditResult');
  elements.toast = document.getElementById('toast');

  elements.metricWords = document.getElementById('metricWords');
  elements.metricHeadings = document.getElementById('metricHeadings');
  elements.metricKeywords = document.getElementById('metricKeywords');
  elements.metricReadability = document.getElementById('metricReadability');

  elements.modalMetaSchema = document.getElementById('modalMetaSchema');
  elements.metaSchemaContent = document.getElementById('metaSchemaContent');
  elements.modalInternalLinks = document.getElementById('modalInternalLinks');
  elements.internalLinkContent = document.getElementById('internalLinkContent');
  elements.modalExport = document.getElementById('modalExport');
}

function showToast(message, type = 'info') {
  elements.toast.textContent = message;
  elements.toast.className = `toast show toast-${type}`;
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3200);
}

function getConfig() {
  const keywords = elements.keywords.value
    .split('\n')
    .map((k) => k.trim())
    .filter(Boolean);
  const internalUrls = elements.internalUrls.value
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean);

  const config = {
    keywords,
    keywordsText: keywords.join(', '),
    language: elements.language.value,
    persona: elements.persona.value,
    outlineInput: elements.outlineInput.value,
    targetLength: elements.targetLength.value,
    includeFaq: elements.includeFaq.checked,
    generateSchema: elements.generateSchema.checked,
    insertInternalLinks: elements.insertInternalLinks.checked,
    brandTerms: elements.brandTerms.value,
    ctaSamples: elements.ctaSamples.value,
    internalUrls,
    clientMode: elements.clientMode.value,
    model: elements.modelName.value || 'gpt-4.1',
    baseUrl: elements.baseUrl.value || 'https://gpt1.shupremium.com/v1',
    apiKey: elements.apiKey.value,
  };

  if (!config.keywords.length) {
    throw new Error('Vui lòng nhập ít nhất một keyword.');
  }
  if (!config.brandTerms.trim()) {
    throw new Error('Vui lòng nhập brand terms.');
  }

  return config;
}

function resolveConfig() {
  try {
    const config = getConfig();
    state.lastConfig = config;
    return config;
  } catch (error) {
    if (state.lastConfig) {
      showToast('Dùng lại cấu hình trước đó.', 'warn');
      return state.lastConfig;
    }
    throw error;
  }
}

function updateApiKeyVisibility() {
  if (elements.clientMode.value === 'proxy') {
    elements.apiKeyLabel.style.display = 'none';
    elements.apiKeyHint.textContent = 'Proxy sẽ sử dụng API key từ máy chủ.';
  } else {
    elements.apiKeyLabel.style.display = 'flex';
    elements.apiKeyHint.textContent = 'API key chỉ lưu trữ local sau khi bạn đồng ý.';
  }
}

function persistApiKey() {
  const remember = elements.rememberKey.checked;
  if (remember) {
    localStorage.setItem('seoWriterRememberKey', 'true');
    if (elements.apiKey.value) {
      localStorage.setItem('seoWriterApiKey', elements.apiKey.value);
      showToast('API key đã được lưu cục bộ.');
    }
  } else {
    localStorage.removeItem('seoWriterRememberKey');
    localStorage.removeItem('seoWriterApiKey');
  }
}

function restoreApiKey() {
  const remember = localStorage.getItem('seoWriterRememberKey') === 'true';
  elements.rememberKey.checked = remember;
  if (remember) {
    const key = localStorage.getItem('seoWriterApiKey');
    if (key) {
      elements.apiKey.value = key;
    }
  }
}

function handlePasteApiKey(event) {
  showToast('Đảm bảo bạn tin cậy trang này trước khi dán API key.', 'warn');
}

function setLoading(button, isLoading, label) {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label || 'Đang xử lý...';
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function extractHeadings(outlineText) {
  const lines = outlineText.split('\n');
  const headings = [];
  lines.forEach((line) => {
    const match = line.match(/^\d+\.\s+(.*)$/);
    if (match) {
      headings.push(match[1].trim());
    }
  });
  return headings;
}

function renderOutline() {
  elements.outlineDisplay.textContent = state.outline || 'Chưa có outline.';
}

function parseSections(markdown, startIndex) {
  const cleaned = markdown.trim();
  if (!cleaned) return [];
  const parts = cleaned.split(/\n(?=##\s+)/g);
  return parts.map((part, idx) => {
    const lines = part.trim().split('\n');
    let headingLine = lines.shift() || '';
    if (!headingLine.startsWith('## ')) {
      const fallback = state.headings[startIndex + idx] || `Phần ${startIndex + idx + 1}`;
      headingLine = `## ${fallback}`;
    }
    const body = lines.join('\n').trim();
    return {
      id: `${Date.now()}-${startIndex + idx}`,
      heading: headingLine.replace(/^##\s*/, '').trim(),
      headingRaw: headingLine,
      body,
      raw: part.trim(),
      index: startIndex + idx,
    };
  });
}

function renderSections() {
  elements.contentBlocks.innerHTML = '';
  state.sections
    .sort((a, b) => a.index - b.index)
    .forEach((section) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'content-block';

      const headingEl = document.createElement('h3');
      headingEl.textContent = section.heading;
      wrapper.appendChild(headingEl);

      const bodyEl = document.createElement('div');
      bodyEl.className = 'content-body';
      bodyEl.innerHTML = formatBody(section.body);
      wrapper.appendChild(bodyEl);

      const toolbar = document.createElement('div');
      toolbar.className = 'content-toolbar';

      const regenerateBtn = document.createElement('button');
      regenerateBtn.type = 'button';
      regenerateBtn.textContent = 'Regenerate';
      regenerateBtn.className = 'ghost';
      regenerateBtn.addEventListener('click', () => regenerateSection(section.index));

      const improveBtn = document.createElement('button');
      improveBtn.type = 'button';
      improveBtn.textContent = 'Improve';
      improveBtn.addEventListener('click', () => improveSection(section.index));

      toolbar.appendChild(regenerateBtn);
      toolbar.appendChild(improveBtn);
      wrapper.appendChild(toolbar);

      elements.contentBlocks.appendChild(wrapper);
    });
}

function getDraftText() {
  const sections = state.sections
    .sort((a, b) => a.index - b.index)
    .map((section) => `${section.headingRaw}\n${section.body}`)
    .join('\n\n');
  return sections;
}

function updateMetrics(config) {
  const draft = getDraftText();
  const stats = AuditRules.buildAuditSummary(draft, config.keywords);
  elements.metricWords.textContent = stats.words;
  elements.metricHeadings.textContent = `${stats.headings.h2} / ${stats.headings.h3}`;
  elements.metricKeywords.textContent = `${stats.coverage}%`;
  elements.metricReadability.textContent = stats.readability || '-';
}

function buildMessages(type, config, extra = {}) {
  const system = state.prompts.system;
  if (!system) throw new Error('Chưa tải prompts.');
  const messages = [
    { role: 'system', content: system },
  ];

  if (type === 'outline') {
    const developer = fillTemplate(state.prompts.outline, {
      keywords: config.keywordsText,
      language: config.language,
      persona: config.persona,
      outlineInput: config.outlineInput || 'Không có',
      targetLength: config.targetLength,
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({ role: 'user', content: 'Hãy sinh outline theo hướng dẫn trên.' });
  }

  if (type === 'sections') {
    const developer = fillTemplate(state.prompts.section, {
      outline: state.outline,
      written: state.sections
        .filter((s) => s.index < extra.startIndex)
        .map((s) => `${s.headingRaw}\n${s.body}`)
        .join('\n\n') || 'Chưa có',
      persona: config.persona,
      brandTerms: config.brandTerms,
      ctaSamples: config.ctaSamples || 'Không có',
      internalUrls: config.internalUrls.join('\n') || 'Không có',
      count: extra.count,
    });
    messages.push({ role: 'developer', content: developer });
    const userContent = [
      `Viết tiếp từ mục H2 số ${extra.startIndex + 1}.`,
      config.insertInternalLinks ? 'Nếu phù hợp, chèn đề xuất internal link như hướng dẫn.' : '',
      config.includeFaq ? 'Nhớ thêm phần FAQ nếu tới mục tương ứng.' : '',
    ]
      .filter(Boolean)
      .join(' ');
    messages.push({ role: 'user', content: userContent || 'Bắt đầu viết.' });
  }

  if (type === 'audit') {
    const developer = fillTemplate(state.prompts.audit, {
      draft: extra.draft,
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({ role: 'user', content: 'Trả về JSON hợp lệ cho checklist audit.' });
  }

  if (type === 'meta') {
    const developer = fillTemplate(state.prompts.meta_schema, {
      title: extra.title,
      summary: extra.summary,
      includeFaq: extra.includeFaq,
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({ role: 'user', content: 'Sinh JSON meta & schema như hướng dẫn.' });
  }

  if (type === 'internalLinks') {
    const developer = fillTemplate(state.prompts.internal_link, {
      content: extra.content,
      urls: config.internalUrls.join('\n') || 'Không có',
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({ role: 'user', content: 'Đưa ra danh sách JSON anchor hợp lệ.' });
  }

  if (type === 'improve') {
    const developer = fillTemplate(state.prompts.section, {
      outline: state.outline,
      written: state.sections
        .filter((s) => s.index !== extra.index)
        .map((s) => `${s.headingRaw}\n${s.body}`)
        .join('\n\n') || 'Chưa có',
      persona: config.persona,
      brandTerms: config.brandTerms,
      ctaSamples: config.ctaSamples || 'Không có',
      internalUrls: config.internalUrls.join('\n') || 'Không có',
      count: 1,
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({
      role: 'user',
      content: `Cải thiện mục với heading "${extra.heading}" để dễ đọc hơn, thêm ví dụ, giữ nguyên fact và cấu trúc heading.`,
    });
  }

  if (type === 'regenerate') {
    const developer = fillTemplate(state.prompts.section, {
      outline: state.outline,
      written: state.sections
        .filter((s) => s.index < extra.index)
        .map((s) => `${s.headingRaw}\n${s.body}`)
        .join('\n\n') || 'Chưa có',
      persona: config.persona,
      brandTerms: config.brandTerms,
      ctaSamples: config.ctaSamples || 'Không có',
      internalUrls: config.internalUrls.join('\n') || 'Không có',
      count: 1,
    });
    messages.push({ role: 'developer', content: developer });
    messages.push({
      role: 'user',
      content: `Viết lại hoàn toàn mục "${extra.heading}" với chất lượng cao hơn.`,
    });
  }

  return messages;
}

async function callLLM(messages, config) {
  const options = {
    baseUrl: config.baseUrl,
    apiKey: config.apiKey,
    model: config.model,
    temperature: 0.35,
    mode: config.clientMode,
  };
  return llmClient.chat(messages, options);
}

async function generateOutline(button) {
  try {
    const config = getConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    setLoading(button, true, 'Đang tạo outline...');
    const messages = buildMessages('outline', config);
    const response = await callLLM(messages, config);
    state.outline = response.trim();
    state.headings = extractHeadings(state.outline);
    state.sections = [];
    state.nextIndex = 0;
    state.lastConfig = config;
    renderOutline();
    renderSections();
    updateMetrics(config);
    showToast('Đã tạo outline.');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Không thể tạo outline.', 'warn');
  } finally {
    setLoading(button, false);
  }
}

async function writeSections(button, continueMode = false) {
  try {
    const config = resolveConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    if (!state.outline) {
      showToast('Chưa có outline.');
      return;
    }
    const startIndex = continueMode ? state.nextIndex : 0;
    if (startIndex >= state.headings.length) {
      showToast('Đã hoàn thành toàn bộ outline.');
      return;
    }
    const remaining = state.headings.length - startIndex;
    const count = Math.min(2, remaining);

    setLoading(button, true, 'Đang viết nội dung...');
    const messages = buildMessages('sections', config, {
      startIndex,
      count,
    });
    const response = await callLLM(messages, config);
    const parsed = parseSections(response, startIndex);
    parsed.forEach((section, idx) => {
      const existingIndex = state.sections.findIndex((s) => s.index === section.index);
      if (existingIndex >= 0) {
        state.sections[existingIndex] = section;
      } else {
        state.sections.push(section);
      }
    });
    state.nextIndex = startIndex + parsed.length;
    state.lastConfig = config;
    renderSections();
    updateMetrics(config);
    showToast('Đã cập nhật nội dung.');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Lỗi khi sinh nội dung.', 'warn');
  } finally {
    setLoading(button, false);
  }
}

async function regenerateSection(index) {
  try {
    const config = resolveConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    const section = state.sections.find((s) => s.index === index);
    if (!section) return;
    setLoading(null, true);
    const messages = buildMessages('regenerate', config, {
      index,
      heading: section.heading,
    });
    const response = await callLLM(messages, config);
    const parsed = parseSections(response, index);
    if (parsed.length) {
      state.sections = state.sections.map((s) => (s.index === index ? parsed[0] : s));
      renderSections();
      updateMetrics(config);
      showToast(`Đã viết lại ${section.heading}.`);
    }
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Không thể regenerate.', 'warn');
  }
}

async function improveSection(index) {
  try {
    const config = resolveConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    const section = state.sections.find((s) => s.index === index);
    if (!section) return;
    const messages = buildMessages('improve', config, {
      index,
      heading: section.heading,
    });
    const response = await callLLM(messages, config);
    const parsed = parseSections(response, index);
    if (parsed.length) {
      state.sections = state.sections.map((s) => (s.index === index ? parsed[0] : s));
      renderSections();
      updateMetrics(config);
      showToast(`Đã cải thiện ${section.heading}.`);
    }
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Không thể cải thiện mục.', 'warn');
  }
}

async function runAudit(button) {
  try {
    const config = resolveConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    const draft = getDraftText();
    if (!draft.trim()) {
      showToast('Chưa có nội dung để audit.', 'warn');
      return;
    }
    setLoading(button, true, 'Đang audit...');
    const messages = buildMessages('audit', config, { draft });
    const response = await callLLM(messages, config);
    let auditData = null;
    try {
      auditData = JSON.parse(response);
    } catch (err) {
      console.warn('Không parse được JSON audit, dùng fallback.');
    }
    state.audit = auditData;
    renderAudit(auditData, config);
    showToast('Đã cập nhật audit.');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Audit thất bại.', 'warn');
  } finally {
    setLoading(button, false);
  }
}

function renderAudit(auditData, config) {
  const draft = getDraftText();
  const stats = AuditRules.buildAuditSummary(draft, config.keywords);
  updateMetrics(config);

  const container = document.createElement('div');
  container.className = 'audit-result';

  const summary = document.createElement('p');
  summary.textContent = auditData?.summary || 'Chưa có dữ liệu LLM. Sử dụng thống kê cục bộ.';
  container.appendChild(summary);

  const items = auditData?.items || [
    { title: 'Keyword coverage', status: stats.coverage > 70 ? 'ok' : 'warn', detail: `Độ phủ ước tính ${stats.coverage}%` },
    { title: 'Heading structure', status: stats.headings.h2 >= 3 ? 'ok' : 'warn', detail: `H2: ${stats.headings.h2}, H3: ${stats.headings.h3}` },
    { title: 'Readability', status: stats.readability >= 50 ? 'ok' : 'warn', detail: `Điểm readability ~${stats.readability}` },
    { title: 'Passive voice', status: stats.passive <= 5 ? 'ok' : 'warn', detail: `${stats.passive} câu nghi bị động` },
  ];

  items.forEach((item) => {
    const block = document.createElement('div');
    block.className = `checklist-item status-${item.status || 'warn'}`;
    const title = document.createElement('strong');
    title.textContent = item.title;
    const detail = document.createElement('p');
    detail.textContent = item.detail || '';
    block.appendChild(title);
    block.appendChild(detail);
    container.appendChild(block);
  });

  if (auditData?.suggestions?.length) {
    const list = document.createElement('ul');
    auditData.suggestions.forEach((s) => {
      const li = document.createElement('li');
      li.textContent = s;
      list.appendChild(li);
    });
    container.appendChild(list);
  }

  if (auditData?.actions?.length) {
    auditData.actions.forEach((action) => {
      const block = document.createElement('div');
      block.className = 'checklist-item status-warn';
      const strong = document.createElement('strong');
      strong.textContent = 'Snippet';
      const pre = document.createElement('pre');
      pre.textContent = action.snippet;
      const detail = document.createElement('p');
      detail.textContent = action.recommendation;
      block.appendChild(strong);
      block.appendChild(pre);
      block.appendChild(detail);
      container.appendChild(block);
    });
  }

  elements.auditResult.innerHTML = '';
  elements.auditResult.appendChild(container);
}

async function generateMetaSchema(button) {
  try {
    const config = resolveConfig();
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    const draft = getDraftText();
    if (!draft.trim()) {
      showToast('Cần có nội dung để sinh meta.', 'warn');
      return;
    }
    setLoading(button, true, 'Đang sinh meta...');
    const title = state.headings[0] || config.keywords[0] || 'SEO Article';
    const summary = draft.slice(0, 600);
    const messages = buildMessages('meta', config, {
      title,
      summary,
      includeFaq: config.includeFaq,
    });
    const response = await callLLM(messages, config);
    let data = null;
    try {
      data = JSON.parse(response);
    } catch (err) {
      throw new Error('Không parse được JSON meta & schema.');
    }
    state.metaSchema = data;
    renderMetaSchema(data);
    elements.modalMetaSchema.showModal();
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Không sinh được meta.', 'warn');
  } finally {
    setLoading(button, false);
  }
}

function renderMetaSchema(data) {
  elements.metaSchemaContent.innerHTML = '';
  if (!data) return;

  if (Array.isArray(data.meta)) {
    const metaList = document.createElement('div');
    metaList.innerHTML = '<h4>Meta đề xuất</h4>';
    data.meta.forEach((item, idx) => {
      const block = document.createElement('div');
      block.className = 'copyable';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Copy';
      const pre = document.createElement('pre');
      pre.textContent = JSON.stringify(item, null, 2);
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(`${item.title}\n${item.description}`);
        showToast('Đã copy meta.');
      });
      block.appendChild(btn);
      block.appendChild(pre);
      metaList.appendChild(block);
    });
    elements.metaSchemaContent.appendChild(metaList);
  }

  if (data.schema) {
    const schemaBlock = document.createElement('div');
    schemaBlock.innerHTML = '<h4>Schema JSON-LD</h4>';
    const code = document.createElement('div');
    code.className = 'copyable';
    const schemaJson = JSON.stringify(data.schema, null, 2);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Copy';
    const pre = document.createElement('pre');
    pre.textContent = schemaJson;
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(schemaJson);
      showToast('Đã copy schema JSON-LD.');
    });
    code.appendChild(btn);
    code.appendChild(pre);
    schemaBlock.appendChild(code);
    elements.metaSchemaContent.appendChild(schemaBlock);
  }
}

async function generateInternalLinks(button) {
  try {
    const config = state.lastConfig || getConfig();
    if (!config.internalUrls.length) {
      showToast('Chưa có URL nội bộ để gợi ý.', 'warn');
      return;
    }
    if (config.clientMode === 'frontend' && !config.apiKey) {
      showToast('Nhập API key để gọi trực tiếp.', 'warn');
      return;
    }
    const draft = getDraftText();
    if (!draft.trim()) {
      showToast('Cần có nội dung để gợi ý internal link.', 'warn');
      return;
    }
    setLoading(button, true, 'Đang gợi ý link...');
    const messages = buildMessages('internalLinks', config, {
      content: draft,
    });
    const response = await callLLM(messages, config);
    let links = [];
    try {
      links = JSON.parse(response);
    } catch (err) {
      throw new Error('Không parse được JSON internal links.');
    }
    state.internalLinks = links;
    renderInternalLinks(links);
    elements.modalInternalLinks.showModal();
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Không gợi ý được internal links.', 'warn');
  } finally {
    setLoading(button, false);
  }
}

function renderInternalLinks(links) {
  elements.internalLinkContent.innerHTML = '';
  if (!links?.length) {
    elements.internalLinkContent.textContent = 'Chưa có gợi ý.';
    return;
  }
  const list = document.createElement('div');
  list.className = 'audit-result';
  links.forEach((item) => {
    const block = document.createElement('div');
    block.className = 'checklist-item status-ok';
    const strong = document.createElement('strong');
    strong.textContent = item.anchor;
    const urlP = document.createElement('p');
    urlP.textContent = item.url;
    const locP = document.createElement('p');
    locP.textContent = `Vị trí: ${item.location}`;
    const ctxP = document.createElement('p');
    ctxP.textContent = item.context || '';
    block.appendChild(strong);
    block.appendChild(urlP);
    block.appendChild(locP);
    block.appendChild(ctxP);
    list.appendChild(block);
  });
  elements.internalLinkContent.appendChild(list);
}

function openExportModal() {
  if (!state.sections.length) {
    showToast('Chưa có nội dung để xuất.', 'warn');
    return;
  }
  elements.modalExport.showModal();
}

function exportMarkdown() {
  const outline = state.outline;
  const sections = state.sections
    .sort((a, b) => a.index - b.index)
    .map((section) => ({
      heading: section.headingRaw,
      body: section.body,
    }));
  const markdown = MarkdownUtils.contentBlocksToMarkdown(outline, sections);
  ExportUtils.downloadMarkdown('export.md', markdown);
}

function exportHTML() {
  const title = state.headings[0] || 'SEO Article';
  const sections = state.sections
    .sort((a, b) => a.index - b.index)
    .map((section) => {
      const bodyHtml = section.body
        .split(/\n\s*\n/g)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
        .join('');
      return `<section><h2>${escapeHtml(section.heading)}</h2>${bodyHtml}</section>`;
    })
    .join('\n');
  const safeTitle = escapeHtml(title);
  const html = `<!DOCTYPE html>\n<html lang="${state.lastConfig?.language || 'vi'}">\n<head>\n  <meta charset="utf-8"/>\n  <title>${safeTitle}</title>\n</head>\n<body>\n  <article>\n    <h1>${safeTitle}</h1>\n    ${sections}\n  </article>\n</body>\n</html>`;
  ExportUtils.downloadHTML('export.html', html);
}

function bindEvents() {
  elements.btnOutline.addEventListener('click', () => generateOutline(elements.btnOutline));
  elements.btnRegenerateOutline.addEventListener('click', () => generateOutline(elements.btnRegenerateOutline));
  elements.btnWriteSections.addEventListener('click', () => writeSections(elements.btnWriteSections, false));
  elements.btnContinue.addEventListener('click', () => writeSections(elements.btnContinue, true));
  elements.btnAudit.addEventListener('click', () => runAudit(elements.btnAudit));
  elements.btnMetaSchema.addEventListener('click', () => generateMetaSchema(elements.btnMetaSchema));
  elements.btnInternalLinks.addEventListener('click', () => generateInternalLinks(elements.btnInternalLinks));
  elements.btnExport.addEventListener('click', openExportModal);
  elements.btnDownloadMarkdown.addEventListener('click', exportMarkdown);
  elements.btnDownloadHtml.addEventListener('click', exportHTML);

  elements.clientMode.addEventListener('change', updateApiKeyVisibility);
  elements.rememberKey.addEventListener('change', persistApiKey);
  elements.apiKey.addEventListener('blur', () => {
    if (elements.rememberKey.checked) persistApiKey();
  });
  elements.apiKey.addEventListener('paste', handlePasteApiKey);
}

async function init() {
  initElements();
  restoreApiKey();
  updateApiKeyVisibility();
  bindEvents();
  try {
    await loadPrompts();
  } catch (error) {
    console.error(error);
    showToast('Không tải được prompts, tải lại trang.', 'warn');
  }
}

document.addEventListener('DOMContentLoaded', init);
