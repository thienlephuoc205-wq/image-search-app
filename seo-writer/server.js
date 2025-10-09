import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || 'https://gpt1.shupremium.com/v1';
const ALLOWED_ORIGINS = ['http://localhost:5500', 'http://127.0.0.1:5500'];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
  })
);

app.use(express.json({ limit: '2mb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
});

app.use('/api', limiter);

app.post('/api/chat', async (req, res) => {
  try {
    const { baseUrl, model, messages, temperature = 0.3 } = req.body || {};
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages phải là mảng.' });
    }
    const apiKey = process.env.SHU_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Thiếu SHU_API_KEY trong môi trường.' });
    }
    const endpoint = `${(baseUrl || BASE_URL).replace(/\/$/, '')}/chat/completions`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || 'gpt-4.1',
        temperature,
        messages,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({
        error: 'LLM request failed',
        status: response.status,
        detail: text,
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    res.json({ content });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || 'Proxy error' });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server listening on port ${PORT}`);
});
