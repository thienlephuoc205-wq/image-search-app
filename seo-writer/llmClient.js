const DEFAULT_TIMEOUT = 60000;

async function chat(messages, options = {}) {
  const {
    baseUrl = 'https://gpt1.shupremium.com/v1',
    apiKey,
    model = 'gpt-4.1',
    temperature = 0.3,
    mode = 'frontend',
    signal,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

  const payload = {
    model,
    temperature,
    messages,
  };

  let endpoint;
  let headers = {
    'Content-Type': 'application/json',
  };

  if (mode === 'proxy') {
    endpoint = '/api/chat';
  } else {
    endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
    if (!apiKey) {
      clearTimeout(timeoutId);
      throw new Error('API key chưa được cung cấp.');
    }
    headers.Authorization = `Bearer ${apiKey}`;
  }

  if (mode === 'proxy') {
    payload.baseUrl = baseUrl;
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        ...headers,
        ...(mode === 'proxy' ? {} : { Authorization: `Bearer ${apiKey}` }),
      },
      body: JSON.stringify(payload),
      signal: signal || controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized: kiểm tra API key hoặc proxy.');
      }
      if (response.status === 429) {
        throw new Error('Rate limit: vui lòng thử lại sau ít phút.');
      }
      if (response.status >= 500) {
        throw new Error('Máy chủ LLM đang gặp sự cố, thử lại sau.');
      }
      const text = await response.text();
      throw new Error(`Yêu cầu thất bại (${response.status}): ${text}`);
    }

    const data = await response.json();
    if (data.choices && data.choices.length) {
      return data.choices[0].message.content;
    }
    if (data.content) {
      return data.content;
    }
    throw new Error('Phản hồi LLM không hợp lệ.');
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Yêu cầu LLM bị timeout.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

window.llmClient = { chat };
