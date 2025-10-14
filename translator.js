#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const DEFAULT_MAX_CHARS = 800;
const DEFAULT_BASE_URL = "https://gpt1.shupremium.com/v1";
const DEFAULT_MODEL = "4o";

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.length === 0) {
    printHelp();
    process.exit(args.length === 0 ? 1 : 0);
  }

  const options = parseArgs(args);
  const inputPath = options.input;
  const absolutePath = path.resolve(process.cwd(), inputPath);

  if (!fs.existsSync(absolutePath)) {
    console.error(`Input file not found: ${absolutePath}`);
    process.exit(1);
  }

  const rawText = fs.readFileSync(absolutePath, "utf8");
  const sections = splitIntoSections(rawText, options.maxChars);

  const apiKey = options.apiKey || process.env.TRANSLATION_API_KEY;
  if (!apiKey) {
    console.error("Missing API key. Provide via --api-key or TRANSLATION_API_KEY env var.");
    process.exit(1);
  }

  const baseUrl = options.baseUrl || process.env.TRANSLATION_BASE_URL || DEFAULT_BASE_URL;
  const model = options.model || process.env.TRANSLATION_MODEL || DEFAULT_MODEL;

  const results = [];

  for (let index = 0; index < sections.length; index += 1) {
    const original = sections[index];
    if (!original.trim()) {
      continue;
    }

    const translated = await translateSection({
      original,
      apiKey,
      baseUrl,
      model,
      systemPrompt: options.systemPrompt,
      temperature: options.temperature,
    });

    results.push({
      original_section: original,
      translated_section: translated,
      order: String(results.length + 1),
    });
  }

  const outputPath = options.output;
  if (outputPath) {
    fs.writeFileSync(path.resolve(process.cwd(), outputPath), JSON.stringify(results, null, 2), "utf8");
  } else {
    process.stdout.write(JSON.stringify(results, null, 2));
  }
}

function printHelp() {
  const message = `Usage: node translator.js --input <file> [options]\n\n` +
    `Options:\n` +
    `  --input <path>           Path to the Vietnamese source text file (required).\n` +
    `  --output <path>          Optional path to write the JSON output. Defaults to stdout.\n` +
    `  --api-key <key>          API key (or set TRANSLATION_API_KEY env var).\n` +
    `  --base-url <url>         Override the API base URL.\n` +
    `  --model <name>           Override the model name (default: ${DEFAULT_MODEL}).\n` +
    `  --max-chars <number>     Maximum characters per section (default: ${DEFAULT_MAX_CHARS}).\n` +
    `  --system-prompt <text>   Custom system prompt for the translator role.\n` +
    `  --temperature <value>    Sampling temperature (default: 0).\n` +
    `  --help                   Show this message.\n`;
  process.stdout.write(message);
}

function parseArgs(args) {
  const options = {
    maxChars: DEFAULT_MAX_CHARS,
    temperature: 0,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    switch (arg) {
      case "--input":
        options.input = args[++i];
        break;
      case "--output":
        options.output = args[++i];
        break;
      case "--api-key":
        options.apiKey = args[++i];
        break;
      case "--base-url":
        options.baseUrl = args[++i];
        break;
      case "--model":
        options.model = args[++i];
        break;
      case "--max-chars":
        options.maxChars = Number.parseInt(args[++i], 10) || DEFAULT_MAX_CHARS;
        break;
      case "--system-prompt":
        options.systemPrompt = args[++i];
        break;
      case "--temperature":
        options.temperature = Number.parseFloat(args[++i]);
        if (!Number.isFinite(options.temperature)) {
          options.temperature = 0;
        }
        break;
      default:
        console.error(`Unknown argument: ${arg}`);
        process.exit(1);
    }
  }

  if (!options.input) {
    console.error("--input is required. Use --help for usage.");
    process.exit(1);
  }

  return options;
}

function splitIntoSections(content, maxChars) {
  const trimmed = content.replace(/\r\n/g, "\n");
  const lines = trimmed.split("\n");
  const sections = [];
  let buffer = [];

  const flushBuffer = () => {
    if (buffer.length === 0) {
      return;
    }
    const joined = buffer.join("\n");
    if (joined.trim()) {
      sections.push(joined);
    }
    buffer = [];
  };

  for (const line of lines) {
    if (/^#{1,6}\s+/.test(line)) {
      flushBuffer();
      sections.push(line);
    } else {
      buffer.push(line);
    }
  }
  flushBuffer();

  return sections.flatMap((section) => chunkSection(section, maxChars));
}

function chunkSection(section, maxChars) {
  if (section.length <= maxChars) {
    return [section];
  }

  const parts = [];
  const paragraphs = section.split(/\n{2,}/);
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) {
      parts.push(current);
    }
    current = "";
  };

  for (let index = 0; index < paragraphs.length; index += 1) {
    const paragraph = paragraphs[index];
    const separator = index === paragraphs.length - 1 ? "" : "\n\n";
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;

    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (current) {
      pushCurrent();
    }

    if (paragraph.length <= maxChars) {
      current = paragraph;
      continue;
    }

    const paragraphChunks = splitLongParagraph(paragraph, maxChars);
    parts.push(...paragraphChunks);
  }

  if (current.trim()) {
    parts.push(current);
  }

  return parts;
}

function splitLongParagraph(paragraph, maxChars) {
  if (paragraph.length <= maxChars) {
    return [paragraph];
  }

  const tokens = paragraph.split(/(\s+)/);
  const segments = [];
  let current = "";

  for (const token of tokens) {
    if (!token) {
      continue;
    }
    if ((current + token).length > maxChars && current.trim()) {
      segments.push(current);
      current = "";
    }

    if (token.length > maxChars) {
      const forcedChunks = chunkByLength(token, maxChars);
      for (const chunk of forcedChunks) {
        if (chunk.length === token.length) {
          if ((current + chunk).length > maxChars && current.trim()) {
            segments.push(current);
            current = "";
          }
          current += chunk;
        } else {
          if (current.trim()) {
            segments.push(current);
            current = "";
          }
          segments.push(chunk);
        }
      }
      continue;
    }

    current += token;
  }

  if (current.trim()) {
    segments.push(current);
  }

  return segments;
}

function chunkByLength(text, maxChars) {
  const chunks = [];
  for (let start = 0; start < text.length; start += maxChars) {
    chunks.push(text.slice(start, start + maxChars));
  }
  return chunks;
}

async function translateSection({ original, apiKey, baseUrl, model, systemPrompt, temperature }) {
  const payload = {
    model,
    temperature,
    messages: [
      {
        role: "system",
        content: systemPrompt || "You are an expert bilingual translator (Vietnamese to English). Translate faithfully without omitting any detail. Preserve formatting and special characters.",
      },
      {
        role: "user",
        content: `Dich day du sang tieng Anh, giu nguyen dinh dang va dau cau:\n\n${original}`,
      },
    ],
  };

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await safeReadText(response);
    throw new Error(`API request failed with status ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const translation = data?.choices?.[0]?.message?.content;
  if (!translation) {
    throw new Error("Empty translation returned by API.");
  }

  return translation.trim();
}

async function safeReadText(response) {
  try {
    return await response.text();
  } catch (error) {
    return "<unable to read error body>";
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
  });
}

module.exports = {
  splitIntoSections,
  chunkSection,
  splitLongParagraph,
  chunkByLength,
};
